import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

const QUOTA_LIMIT = 10 * 1024 * 1024; // 10MB
// Go up 1 level from hyperviser-project to workspace root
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

// GET - Get VM details
export async function GET(request, { params }) {
  try {
    // In Next.js 15+, params might be a Promise
    const resolvedParams = params instanceof Promise ? await params : params;
    const { vmName } = resolvedParams;
    
    if (!vmName || vmName.trim() === '') {
      return NextResponse.json({ error: 'VM name is required' }, { status: 400 });
    }
    const vmPath = path.join(BASE_DIR, vmName);
    
    if (!fs.existsSync(vmPath)) {
      return NextResponse.json({ error: 'VM not found' }, { status: 404 });
    }
    
    const usage = calculateVMUsage(vmName);
    
    return NextResponse.json({
      name: vmName,
      active: true,
      running: true,
      quota_limit: QUOTA_LIMIT,
      current_usage: usage,
    });
  } catch (error) {
    console.error('Error getting VM:', error);
    return NextResponse.json({ error: 'Failed to get VM' }, { status: 500 });
  }
}

