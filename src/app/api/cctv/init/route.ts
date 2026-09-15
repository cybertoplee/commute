import { NextResponse } from 'next/server';
import { executeSQL, queryTable, insertRows } from '@root/egdesk-helpers';
import fs from 'fs';
import path from 'path';

export async function GET() {
  try {
    // 1. Create cctv_settings table if it doesn't exist
    await executeSQL(`
      CREATE TABLE IF NOT EXISTS cctv_settings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        key TEXT UNIQUE NOT NULL,
        value TEXT NOT NULL
      )
    `);

    // 2. Create cctv_events table if it doesn't exist
    await executeSQL(`
      CREATE TABLE IF NOT EXISTS cctv_events (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        timestamp TEXT NOT NULL,
        type TEXT NOT NULL,
        description TEXT,
        file_path TEXT
      )
    `);

    // 3. Ensure the base storage path setting exists
    let cctvPath = 'c:/dev/cctv';
    try {
      const res = await queryTable('cctv_settings');
      const rows = res.rows || [];
      const pathSetting = rows.find((r: any) => r.key === 'storage_path');
      
      if (pathSetting && pathSetting.value) {
        cctvPath = pathSetting.value;
      } else {
        // Insert default setting
        await insertRows('cctv_settings', [{
          key: 'storage_path',
          value: cctvPath
        }]);
      }
    } catch (e) {
      console.error('Failed to get/set cctv_settings storage_path', e);
    }

    // 4. Create directories
    const movePath = path.join(cctvPath, 'move');
    const imagesPath = path.join(cctvPath, 'images');

    if (!fs.existsSync(movePath)) {
      fs.mkdirSync(movePath, { recursive: true });
    }
    
    if (!fs.existsSync(imagesPath)) {
      fs.mkdirSync(imagesPath, { recursive: true });
    }

    return NextResponse.json({ success: true, storagePath: cctvPath });
  } catch (err: any) {
    console.error('CCTV init failed:', err);
    return NextResponse.json({ success: false, error: err.message || 'Initialization failed' }, { status: 500 });
  }
}
