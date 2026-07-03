import { queryTable } from './egdesk-helpers';

async function testQuery() {
  try {
    const res = await queryTable('students');
    console.log('Students count:', res.rows?.length);
    if (res.rows) {
      res.rows.forEach((row: any) => {
        console.log(`Student ID: ${row.id}, Name: ${row.name}, Class ID: ${row.class_id}`);
        console.log(`  face_vector: ${row.face_vector ? `length ${row.face_vector.length}` : 'NULL'}`);
        console.log(`  profile_image: ${row.profile_image ? `length ${row.profile_image.length}` : 'NULL'}`);
      });
    }
  } catch (e: any) {
    console.error('Query error:', e.message);
  }
}

testQuery();
