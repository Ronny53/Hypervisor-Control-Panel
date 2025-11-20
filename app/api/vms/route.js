import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

const MAX_VMS = 3;
const QUOTA_LIMIT = 10 * 1024 * 1024; // 10MB

const BASE_DIR = path.join(process.cwd(), '..');

// Helper function to calculate VM usage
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

// GET - List all VMs
export async function GET() {
  try {
    const vms = [];
    const directories = fs.readdirSync(BASE_DIR, { withFileTypes: true });
    
    // Check for VM directories (exclude system directories)
    const excludeDirs = ['Shared', 'hyperviser-project', 'node_modules', '.git', '.next', '.vscode', 'hyperviser.exe', 'hyperviser.c'];
    
    for (const dirent of directories) {
      // Skip if it's not a directory or if it's in the exclude list
      if (!dirent.isDirectory() || excludeDirs.includes(dirent.name)) {
        continue;
      }
      
      // Skip hidden directories (starting with .)
      if (dirent.name.startsWith('.')) {
        continue;
      }
      
      // Skip if it's a file (like hyperviser.exe, hyperviser.c)
      if (!dirent.isDirectory()) {
        continue;
      }
      
      try {
        const vmPath = path.join(BASE_DIR, dirent.name);
        const usage = calculateVMUsage(dirent.name);
        
        // Check if there's a session file or we can determine if it's logged in
        // For simplicity, we'll check if the directory exists and has files
        const files = fs.readdirSync(vmPath);
        const isLoggedIn = files.length > 0 || true; // Assume logged in if directory exists
        
        vms.push({
          name: dirent.name,
          active: true,
          running: isLoggedIn,
          quota_limit: QUOTA_LIMIT,
          current_usage: usage,
        });
      } catch (error) {
        // Skip directories that can't be read
        console.warn(`Skipping directory ${dirent.name}:`, error.message);
        continue;
      }
    }
    
    return NextResponse.json({ vms, maxVMs: MAX_VMS });
  } catch (error) {
    console.error('Error listing VMs:', error);
    return NextResponse.json({ error: 'Failed to list VMs' }, { status: 500 });
  }
}

// POST - Create a new VM
export async function POST(request) {
  try {
    const body = await request.json();
    const { vmName, username, password } = body;
    
    if (!vmName || !username || !password) {
      return NextResponse.json({ error: 'VM name, username, and password are required' }, { status: 400 });
    }
    
    // Check current VM count
    const vmsResponse = await GET();
    const vmsData = await vmsResponse.json();
    if (vmsData.vms.length >= MAX_VMS) {
      return NextResponse.json({ error: 'Maximum number of VMs are already running' }, { status: 400 });
    }
    
    // Check if VM already exists
    const vmPath = path.join(BASE_DIR, vmName);
    if (fs.existsSync(vmPath)) {
      return NextResponse.json({ error: 'A VM with this name already exists' }, { status: 400 });
    }
    
    // Verify credentials
    const usersPath = path.join(BASE_DIR, 'users.txt');
    if (!fs.existsSync(usersPath)) {
      console.error('Users file not found at:', usersPath);
      return NextResponse.json({ error: 'Users file not found' }, { status: 500 });
    }
    
    const usersContent = fs.readFileSync(usersPath, 'utf-8');
    const lines = usersContent.split(/\r?\n/).filter(line => line.trim()); // Handle both \n and \r\n
    let loginSuccess = false;
    
    console.log('Attempting login for:', username);
    console.log('Users file content:', usersContent);
    console.log('Parsed lines:', lines);
    
    for (const line of lines) {
      const trimmedLine = line.trim();
      if (!trimmedLine) continue; // Skip empty lines
      
      const colonIndex = trimmedLine.indexOf(':');
      if (colonIndex === -1) continue; // Skip invalid lines
      
      const fileUsername = trimmedLine.substring(0, colonIndex).trim();
      const filePassword = trimmedLine.substring(colonIndex + 1).trim();
      
      console.log('Comparing:', { fileUsername, filePassword, username, password });
      
      if (fileUsername === username && filePassword === password) {
        loginSuccess = true;
        console.log('Login successful!');
        break;
      }
    }
    
    if (!loginSuccess) {
      console.log('Login failed for:', username);
      return NextResponse.json({ error: 'Invalid credentials. Please check your username and password.' }, { status: 401 });
    }
    
    // Create VM directory
    fs.mkdirSync(vmPath, { recursive: true });
    
    const usage = calculateVMUsage(vmName);
    
    return NextResponse.json({
      success: true,
      vm: {
        name: vmName,
        active: true,
        running: true,
        quota_limit: QUOTA_LIMIT,
        current_usage: usage,
      },
    });
  } catch (error) {
    console.error('Error creating VM:', error);
    return NextResponse.json({ error: 'Failed to create VM' }, { status: 500 });
  }
}

