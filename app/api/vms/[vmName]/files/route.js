import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

const QUOTA_LIMIT = 10 * 1024 * 1024; // 10MB
const BASE_DIR = path.join(process.cwd(), '..');

function calculateVMUsage(vmName) {
  const vmPath = path.join(BASE_DIR, vmName);
  if (!fs.existsSync(vmPath)) return 0;
  
  let totalSize = 0;
  try {
    const files = fs.readdirSync(vmPath);
    for (const file of files) {
      const filePath = path.join(vmPath, file);
      const stats = fs.statSync(filePath);
      if (stats.isFile()) {
        totalSize += stats.size;
      }
    }
  } catch (error) {
    console.error('Error calculating VM usage:', error);
  }
  return totalSize;
}

// GET - List files in VM
export async function GET(request, { params }) {
  try {
    const resolvedParams = params instanceof Promise ? await params : params;
    const { vmName } = resolvedParams;
    
    console.log('Files GET - params:', resolvedParams, 'vmName:', vmName);
    
    if (!vmName || vmName.trim() === '') {
      console.error('Files GET - VM name is missing or empty');
      return NextResponse.json({ error: 'VM name is required' }, { status: 400 });
    }
    
    const vmPath = path.join(BASE_DIR, vmName);
    
    if (!fs.existsSync(vmPath)) {
      return NextResponse.json({ error: 'VM not found' }, { status: 404 });
    }
    
    const files = fs.readdirSync(vmPath, { withFileTypes: true })
      .filter(dirent => dirent.isFile())
      .map(dirent => {
        const filePath = path.join(vmPath, dirent.name);
        const stats = fs.statSync(filePath);
        return {
          name: dirent.name,
          size: stats.size,
        };
      });
    
    return NextResponse.json({ files });
  } catch (error) {
    console.error('Error listing files:', error);
    return NextResponse.json({ error: 'Failed to list files' }, { status: 500 });
  }
}

// POST - Create file in VM
export async function POST(request, { params }) {
  try {
    const resolvedParams = params instanceof Promise ? await params : params;
    const { vmName } = resolvedParams;
    
    if (!vmName || vmName.trim() === '') {
      return NextResponse.json({ error: 'VM name is required' }, { status: 400 });
    }
    const body = await request.json();
    const { filename } = body;
    
    if (!filename) {
      return NextResponse.json({ error: 'Filename is required' }, { status: 400 });
    }
    
    const vmPath = path.join(BASE_DIR, vmName);
    if (!fs.existsSync(vmPath)) {
      return NextResponse.json({ error: 'VM not found' }, { status: 404 });
    }
    
    // Check quota
    const currentUsage = calculateVMUsage(vmName);
    const estimatedNewSize = 1024; // Estimated size for new file
    
    if (currentUsage + estimatedNewSize > QUOTA_LIMIT) {
      return NextResponse.json({ error: 'Quota limit would be exceeded' }, { status: 400 });
    }
    
    const filePath = path.join(vmPath, filename);
    if (fs.existsSync(filePath)) {
      return NextResponse.json({ error: 'File already exists' }, { status: 400 });
    }
    
    // Create file with default content
    fs.writeFileSync(filePath, `This is a file in ${vmName}.\n`);
    
    const newUsage = calculateVMUsage(vmName);
    
    return NextResponse.json({
      success: true,
      message: `File created: ${filename}`,
      usage: newUsage,
    });
  } catch (error) {
    console.error('Error creating file:', error);
    return NextResponse.json({ error: 'Failed to create file' }, { status: 500 });
  }
}

// DELETE - Delete file from VM
export async function DELETE(request, { params }) {
  try {
    // In Next.js 15+, params might be a Promise
    const resolvedParams = params instanceof Promise ? await params : params;
    const { vmName } = resolvedParams;
    
    if (!vmName || vmName.trim() === '') {
      return NextResponse.json({ error: 'VM name is required' }, { status: 400 });
    }
    const { searchParams } = new URL(request.url);
    const filename = searchParams.get('filename');
    
    if (!filename) {
      return NextResponse.json({ error: 'Filename is required' }, { status: 400 });
    }
    
    const vmPath = path.join(BASE_DIR, vmName);
    if (!fs.existsSync(vmPath)) {
      return NextResponse.json({ error: 'VM not found' }, { status: 404 });
    }
    
    const filePath = path.join(vmPath, filename);
    if (!fs.existsSync(filePath)) {
      return NextResponse.json({ error: 'File not found' }, { status: 404 });
    }
    
    fs.unlinkSync(filePath);
    
    const newUsage = calculateVMUsage(vmName);
    
    return NextResponse.json({
      success: true,
      message: `File deleted successfully`,
      usage: newUsage,
    });
  } catch (error) {
    console.error('Error deleting file:', error);
    return NextResponse.json({ error: 'Failed to delete file' }, { status: 500 });
  }
}

