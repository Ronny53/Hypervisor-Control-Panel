'use client';

import { useState, useEffect } from 'react';

export default function SharedFiles() {
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [initialLoad, setInitialLoad] = useState(true);

  const fetchSharedFiles = async (isInitial = false) => {
    try {
      // Only show loading state on initial load
      if (isInitial) {
        setLoading(true);
      }
      const response = await fetch('/api/shared');
      const data = await response.json();
      if (data.files) {
        setFiles(data.files);
      }
    } catch (err) {
      console.error('Error fetching shared files:', err);
    } finally {
      if (isInitial) {
        setLoading(false);
        setInitialLoad(false);
      }
    }
  };

  useEffect(() => {
    let isMounted = true;
    let intervalId = null;
    
    // Initial load
    const doInitialLoad = async () => {
      await fetchSharedFiles(true);
      if (isMounted) {
        // Start background refresh after initial load
        intervalId = setInterval(() => {
          if (isMounted) {
            fetchSharedFiles(false);
          }
        }, 5000); // Refresh every 5 seconds
      }
    };
    
    doInitialLoad();
    
    return () => {
      isMounted = false;
      if (intervalId) clearInterval(intervalId);
    };
  }, []);

  const formatBytes = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
          Shared Files
        </h2>
        <button
          onClick={fetchSharedFiles}
          className="px-3 py-1 bg-gray-600 text-white rounded hover:bg-gray-700 transition-colors text-sm"
        >
          Refresh
        </button>
      </div>
      {loading ? (
        <p className="text-gray-600 dark:text-gray-400">Loading...</p>
      ) : files.length === 0 ? (
        <p className="text-gray-600 dark:text-gray-400 text-center py-4">
          No files in the shared folder
        </p>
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
  );
}

