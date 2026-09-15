import { NextResponse } from 'next/server';
import { queryTable } from '@root/egdesk-helpers';

export async function POST(req: Request) {
  try {
    const { code } = await req.json();
    let correctCode = '12345678';
    
    try {
      const res = await queryTable('tkd_system_settings');
      const rows = res.rows || [];
      const codeSetting = rows.find((r: any) => r.key === 'security_code');
      if (codeSetting && codeSetting.value) {
        correctCode = codeSetting.value;
      }
    } catch (e) {
      // Ignore
    }

    if (code === correctCode) {
      return NextResponse.json({ success: true });
    } else {
      return NextResponse.json({ success: false, error: '보안코드가 일치하지 않습니다.' }, { status: 401 });
    }
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
