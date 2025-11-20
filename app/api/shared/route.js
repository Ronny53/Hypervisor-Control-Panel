import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

const BASE_DIR = path.join(process.cwd(), '..');

// GET - List files in Shared folder
export async function GET() {
  try {
    const sharedPath = path.join(BASE_DIR, 'Shared');
    
    if (!fs.existsSync(sharedPath)) {
      return NextResponse.json({ files: [] });
    }
    
    const files = fs.readdirSync(sharedPath, { withFileTypes: true })
      .filter(dirent => dirent.isFile())
      .map(dirent => {
        const filePath = path.join(sharedPath, dirent.name);
        const stats = fs.statSync(filePath);
        return {
          name: dirent.name,
          size: stats.size,
        };
      });
    
    return NextResponse.json({ files });
  } catch (error) {
    console.error('Error listing shared files:', error);
    return NextResponse.json({ error: 'Failed to list shared files' }, { status: 500 });
  }
}

