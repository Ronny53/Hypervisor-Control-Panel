'use client';

import { useState, useEffect } from 'react';

export default function VMDashboard({ vm, onBack }) {
  const [files, setFiles] = useState([]);
  const [storage, setStorage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [newFileName, setNewFileName] = useState('');
  const [shareFileName, setShareFileName] = useState('');
  const [shareType, setShareType] = useState('vm');
  const [recipientName, setRecipientName] = useState('');
  const [deleteFileName, setDeleteFileName] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [availableVMs, setAvailableVMs] = useState([]);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError('');
      
      if (!vm || !vm.name) {
        console.error('VMDashboard - Invalid VM:', vm);
        setError('Invalid VM selected');
        setLoading(false);
        return;
      }
      
      console.log('VMDashboard - Fetching data for VM:', vm.name);
      const encodedName = encodeURIComponent(vm.name);
      console.log('VMDashboard - Encoded VM name:', encodedName);
      
      const [filesRes, storageRes, vmsRes] = await Promise.all([
        fetch(`/api/vms/${encodedName}/files`),
        fetch(`/api/vms/${encodedName}/storage`),
        fetch('/api/vms'),
      ]);

      // Check each response individually to provide better error messages
      if (!filesRes.ok) {
        const errorData = await filesRes.json().catch(() => ({}));
        throw new Error(errorData.error || `Failed to fetch files: ${filesRes.status}`);
      }
      
      if (!storageRes.ok) {
        const errorData = await storageRes.json().catch(() => ({}));
        throw new Error(errorData.error || `Failed to fetch storage: ${storageRes.status}`);
      }
      
      if (!vmsRes.ok) {
        const errorData = await vmsRes.json().catch(() => ({}));
        throw new Error(errorData.error || `Failed to fetch VMs: ${vmsRes.status}`);
      }

      const filesData = await filesRes.json();
      const storageData = await storageRes.json();
      const vmsData = await vmsRes.json();

      if (filesData.files) setFiles(filesData.files);
      if (storageData && !storageData.error) setStorage(storageData);
      if (vmsData.vms) {
        // Filter out current VM and only show logged in VMs
        setAvailableVMs(
          vmsData.vms.filter((v) => v.name !== vm.name && v.running)
        );
      }
    } catch (err) {
      console.error('Error fetching data:', err);
      setError(err.message || 'Failed to load VM data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let isMounted = true;
    let intervalId = null;
    
    const fetchDataSafely = async () => {
      if (!isMounted) return;
      try {
        await fetchData();
      } catch (err) {
        // Error already handled in fetchData
      }
    };
    
    fetchDataSafely();
    
    // Refrewshing only if there is no error - check error state before each fetch
    intervalId = setInterval(() => {
      if (isMounted) {
        fetchDataSafely();
      }
    }, 3000);
    
    return () => {
      isMounted = false;
      if (intervalId) clearInterval(intervalId);
    };
  }, [vm.name]);

  const handleCreateFile = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!newFileName.trim()) {
      setError('File name is required');
      return;
    }

    try {
      const response = await fetch(`/api/vms/${vm.name}/files`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filename: newFileName.trim() }),
      });

      const data = await response.json();

      if (response.ok) {
        setShowCreateModal(false);
        setNewFileName('');
        setSuccess('File created successfully');
        fetchData();
        setTimeout(() => setSuccess(''), 3000);
      } else {
        setError(data.error || 'Failed to create file');
      }
    } catch (err) {
      console.error('Error creating file:', err);
      setError('Failed to create file');
    }
  };

  const handleDeleteFile = async () => {
    setError('');
    setSuccess('');

    try {
      const response = await fetch(
        `/api/vms/${vm.name}/files?filename=${encodeURIComponent(deleteFileName)}`,
        { method: 'DELETE' }
      );

      const data = await response.json();

      if (response.ok) {
        setShowDeleteModal(false);
        setDeleteFileName('');
        setSuccess('File deleted successfully');
        fetchData();
        setTimeout(() => setSuccess(''), 3000);
      } else {
        setError(data.error || 'Failed to delete file');
      }
    } catch (err) {
      console.error('Error deleting file:', err);
      setError('Failed to delete file');
    }
  };

  const handleShareFile = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!shareFileName.trim()) {
      setError('File name is required');
      return;
    }

    if (shareType === 'vm' && !recipientName.trim()) {
      setError('Recipient VM name is required');
      return;
    }

    try {
      const response = await fetch(`/api/vms/${vm.name}/share`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          filename: shareFileName.trim(),
          shareType,
          recipientName: shareType === 'vm' ? recipientName.trim() : null,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setShowShareModal(false);
        setShareFileName('');
        setRecipientName('');
        setSuccess(data.message || 'File shared successfully');
        fetchData();
        setTimeout(() => setSuccess(''), 3000);
      } else {
        setError(data.error || 'Failed to share file');
      }
    } catch (err) {
      console.error('Error sharing file:', err);
      setError('Failed to share file');
    }
  };

  const formatBytes = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  // Early return if VM is invalid
  if (!vm || !vm.name) {
    return (
      <div className="w-full max-w-6xl mx-auto p-6">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
          <div className="text-center py-8">
            <p className="text-red-600 dark:text-red-400 mb-4">Invalid VM selected</p>
            <button
              onClick={onBack}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Back to Main Menu
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (loading && !storage) {
    return (
      <div className="w-full max-w-6xl mx-auto p-6">
        <div className="text-center py-8">
          <p className="text-gray-600 dark:text-gray-400">Loading VM...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-6xl mx-auto p-6">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
              {vm.name} - VM Dashboard
            </h1>
            <p className="text-gray-600 dark:text-gray-400 mt-1">
              Manage your virtual machine files and storage
            </p>
          </div>
          <button
            onClick={onBack}
            className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
          >
            Back to Main Menu
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-100 dark:bg-red-900 border border-red-400 rounded-lg">
            <p className="text-red-800 dark:text-red-200 text-sm">{error}</p>
          </div>
        )}

        {success && (
          <div className="mb-4 p-3 bg-green-100 dark:bg-green-900 border border-green-400 rounded-lg">
            <p className="text-green-800 dark:text-green-200 text-sm">{success}</p>
          </div>
        )}

        {/* Storage Usage */}
        {storage && (
          <div className="mb-6 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
            <h2 className="text-lg font-semibold mb-2 text-gray-900 dark:text-white">
              Storage Usage
            </h2>
            <div className="flex justify-between text-sm text-gray-600 dark:text-gray-400 mb-2">
              <span>
                {formatBytes(storage?.usage || 0)} / {formatBytes(storage?.quota_limit || 0)}
              </span>
              <span className="font-medium">
                {storage?.percentage ? storage.percentage.toFixed(1) : '0.0'}% used
              </span>
            </div>
            <div className="w-full bg-gray-200 dark:bg-gray-600 rounded-full h-3">
              <div
                className={`h-3 rounded-full transition-all ${
                  storage?.percentage > 90
                    ? 'bg-red-600'
                    : storage?.percentage > 70
                    ? 'bg-yellow-600'
                    : 'bg-blue-600'
                }`}
                style={{ width: `${Math.min(storage?.percentage || 0, 100)}%` }}
              />
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          <button
            onClick={() => setShowCreateModal(true)}
            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
          >
            Create File
          </button>
          <button
            onClick={() => setShowDeleteModal(true)}
            className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
          >
            Delete File
          </button>
          <button
            onClick={() => setShowShareModal(true)}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Share File
          </button>
          <button
            onClick={fetchData}
            className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
          >
            Refresh
          </button>
        </div>

        {/* Files List */}
        <div>
          <h2 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">
            Files ({files.length})
          </h2>
          {files.length === 0 ? (
            <div className="text-center py-8 border border-gray-300 dark:border-gray-600 rounded-lg">
              <p className="text-gray-600 dark:text-gray-400">
                No files found. Create your first file!
              </p>
            </div>
          ) : (
            <div className="border border-gray-300 dark:border-gray-600 rounded-lg overflow-hidden">
              <table className="w-full">
                <thead className="bg-gray-100 dark:bg-gray-700">
                  <tr>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900 dark:text-white">
                      File Name
                    </th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900 dark:text-white">
                      Size
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {files.map((file, index) => (
                    <tr
                      key={index}
                      className="border-t border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700"
                    >
                      <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">
                        {file.name}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                        {formatBytes(file.size)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Create File Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 w-full max-w-md">
            <h2 className="text-2xl font-bold mb-4 text-gray-900 dark:text-white">
              Create New File
            </h2>
            <form onSubmit={handleCreateFile}>
              <div className="mb-4">
                <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">
                  File Name
                </label>
                <input
                  type="text"
                  value={newFileName}
                  onChange={(e) => setNewFileName(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  placeholder="Enter file name"
                  required
                />
              </div>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateModal(false);
                    setNewFileName('');
                    setError('');
                  }}
                  className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                >
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete File Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 w-full max-w-md">
            <h2 className="text-2xl font-bold mb-4 text-gray-900 dark:text-white">
              Delete File
            </h2>
            <div className="mb-4">
              <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">
                File Name
              </label>
              <select
                value={deleteFileName}
                onChange={(e) => setDeleteFileName(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                required
              >
                <option value="">Select a file</option>
                {files.map((file, index) => (
                  <option key={index} value={file.name}>
                    {file.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowDeleteModal(false);
                  setDeleteFileName('');
                  setError('');
                }}
                className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteFile}
                disabled={!deleteFileName}
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Share File Modal */}
      {showShareModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 w-full max-w-md">
            <h2 className="text-2xl font-bold mb-4 text-gray-900 dark:text-white">
              Share File
            </h2>
            <form onSubmit={handleShareFile}>
              <div className="mb-4">
                <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">
                  File Name
                </label>
                <select
                  value={shareFileName}
                  onChange={(e) => setShareFileName(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  required
                >
                  <option value="">Select a file</option>
                  {files.map((file, index) => (
                    <option key={index} value={file.name}>
                      {file.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="mb-4">
                <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">
                  Share Type
                </label>
                <select
                  value={shareType}
                  onChange={(e) => setShareType(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                >
                  <option value="vm">Share with another VM</option>
                  <option value="shared">Share to public folder</option>
                </select>
              </div>
              {shareType === 'vm' && (
                <div className="mb-4">
                  <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">
                    Recipient VM
                  </label>
                  <select
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    required
                  >
                    <option value="">Select a VM</option>
                    {availableVMs.map((v) => (
                      <option key={v.name} value={v.name}>
                        {v.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowShareModal(false);
                    setShareFileName('');
                    setRecipientName('');
                    setError('');
                  }}
                  className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Share
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

