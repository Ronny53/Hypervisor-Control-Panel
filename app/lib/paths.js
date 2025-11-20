import path from 'path';

export function getWorkspaceRoot() {
  return path.join(process.cwd(), '../..');
}

export function getVMPath(vmName) {
  return path.join(getWorkspaceRoot(), vmName);
}

export function getSharedPath() {
  return path.join(getWorkspaceRoot(), 'Shared');
}

export function getUsersPath() {
  return path.join(getWorkspaceRoot(), 'users.txt');
}

