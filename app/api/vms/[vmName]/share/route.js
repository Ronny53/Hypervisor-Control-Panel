import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

const QUOTA_LIMIT = 10 * 1024 * 1024; // 10MB

const BASE_DIR = path.join(process.cwd(), '..');

function calculateVMUsage(vmName) {
  const vmPath = path.join(BASE_DIR, vmName);
  if (!fs.existsSync(vmPath)) return 0;
  
//localhost:3000//vms/harry/files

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

// POST - Share file
export async function POST(request, { params }) {
  try {
    const resolvedParams = params instanceof Promise ? await params : params;
    const { vmName } = resolvedParams;
    
    if (!vmName || vmName.trim() === '') {
      return NextResponse.json({ error: 'VM name is required' }, { status: 400 });
    }
    const body = await request.json();
    const { filename, shareType, recipientName } = body;
    
    if (!filename || !shareType) {
      return NextResponse.json({ error: 'Filename and share type are required' }, { status: 400 });
    }
    
    const senderPath = path.join(BASE_DIR, vmName);
    if (!fs.existsSync(senderPath)) {
      return NextResponse.json({ error: 'Sender VM not found' }, { status: 404 });
    }
    
    const srcPath = path.join(senderPath, filename);
    if (!fs.existsSync(srcPath)) {
      return NextResponse.json({ error: 'Source file not found' }, { status: 404 });
    }
    
    if (shareType === 'vm') {
      // Share with another VM
      if (!recipientName) {
        return NextResponse.json({ error: 'Recipient VM name is required' }, { status: 400 });
      }
      
      if (vmName === recipientName) {
        return NextResponse.json({ error: 'You cannot share a file with yourself' }, { status: 400 });
      }
      
      const recipientPath = path.join(BASE_DIR, recipientName);
      if (!fs.existsSync(recipientPath)) {
        return NextResponse.json({ error: 'Recipient VM not found' }, { status: 404 });
      }
      
      // Check recipient quota
      const recipientUsage = calculateVMUsage(recipientName);
      const fileStats = fs.statSync(srcPath);
      
      if (recipientUsage + fileStats.size > QUOTA_LIMIT) {
        return NextResponse.json({ error: 'Recipient VM does not have enough storage space' }, { status: 400 });
      }
      
      const destPath = path.join(recipientPath, filename);
      fs.copyFileSync(srcPath, destPath);
      
      return NextResponse.json({
        success: true,
        message: `File '${filename}' shared successfully with '${recipientName}'`,
      });
    } else if (shareType === 'shared') {
      // Share to public Shared folder
      const sharedPath = path.join(BASE_DIR, 'Shared');
      if (!fs.existsSync(sharedPath)) {
        fs.mkdirSync(sharedPath, { recursive: true });
      }
      
      const destPath = path.join(sharedPath, `${vmName}_${filename}`);
      fs.copyFileSync(srcPath, destPath);
      
      return NextResponse.json({
        success: true,
        message: `File '${filename}' shared successfully to the public folder`,
      });
    } else {
      return NextResponse.json({ error: 'Invalid share type' }, { status: 400 });
    }
  } catch (error) {
    console.error('Error sharing file:', error);
    return NextResponse.json({ error: 'Failed to share file' }, { status: 500 });
  }
}

