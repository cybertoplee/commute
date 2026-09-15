import { NextResponse } from 'next/server';
import { deleteRows } from '../../../../../../egdesk-helpers';

export async function GET() {
  try {
    await deleteRows('payment_records', { depositor_name: '김태권부모' });
    await deleteRows('payment_records', { depositor_name: '이마샬교육비' });
    await deleteRows('payment_records', { depositor_name: '알수없는입금자' });
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message });
  }
}
