'use client';

import { useState, useEffect } from 'react';

export default function HypervisorMain({ onSelectVM }) {
  const [vms, setVms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [initialLoad, setInitialLoad] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [vmName, setVmName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [maxVMs, setMaxVMs] = useState(3);

  const fetchVMs = async (isInitial = false) => {
    try {
      // Only show loading state on initial load
      if (isInitial) {
        setLoading(true);
      }
      setError('');
      const response = await fetch('/api/vms');
      if (!response.ok) {
        throw new Error('Failed to fetch VMs');
      }
      const data = await response.json();
      if (data.vms) {
        setVms(data.vms);
        setMaxVMs(data.maxVMs || 3);
      }
    } catch (err) {
      console.error('Error fetching VMs:', err);
      setError('Failed to load VMs');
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
      await fetchVMs(true);
      if (isMounted) {
        // Start background refresh after initial load
        intervalId = setInterval(() => {
          if (isMounted) {
            fetchVMs(false);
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

  const handleCreateVM = async (e) => {
    e.preventDefault();
    setError('');
    
    if (!vmName.trim() || !username.trim() || !password.trim()) {
      setError('All fields are required');
      return;
    }

    try {
      const response = await fetch('/api/vms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ vmName: vmName.trim(), username, password }),
      });

      const data = await response.json();

      if (response.ok) {
        setShowCreateModal(false);
        setVmName('');
        setUsername('');
        setPassword('');
        // Refresh VM list without showing loading
        fetchVMs(false);
        // Auto-select the new VM
        if (data.vm) {
          onSelectVM(data.vm);
        }
      } else {
        setError(data.error || 'Failed to create VM');
      }
    } catch (err) {
      console.error('Error creating VM:', err);
      setError('Failed to create VM');
    }
  };

  const formatBytes = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  return (
    <div className="w-full max-w-6xl mx-auto p-6">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Hypervisor Control Panel
          </h1>
          <button
            onClick={() => setShowCreateModal(true)}
            disabled={vms.length >= maxVMs}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
          >
            Create New VM
          </button>
        </div>

        {vms.length >= maxVMs && (
          <div className="mb-4 p-3 bg-yellow-100 dark:bg-yellow-900 border border-yellow-400 rounded-lg">
            <p className="text-yellow-800 dark:text-yellow-200">
              Maximum number of VMs ({maxVMs}) reached
            </p>
          </div>
        )}

        {loading ? (
          <div className="text-center py-8">
            <p className="text-gray-600 dark:text-gray-400">Loading VMs...</p>
          </div>
        ) : vms.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-gray-600 dark:text-gray-400 mb-4">
              No VMs are currently active
            </p>
            <button
              onClick={() => setShowCreateModal(true)}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Create Your First VM
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {vms.map((vm) => (
              <div
                key={vm.name}
                className="border border-gray-300 dark:border-gray-600 rounded-lg p-4 hover:shadow-md transition-shadow cursor-pointer bg-gray-50 dark:bg-gray-700"
                onClick={() => vm.running && onSelectVM(vm)}
              >
                <div className="flex justify-between items-start mb-2">
                  <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
                    {vm.name}
                  </h3>
                  <span
                    className={`px-2 py-1 rounded text-xs ${
                      vm.running
                        ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                        : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
                    }`}
                  >
                    {vm.running ? 'Logged In' : 'Awaiting Login'}
                  </span>
                </div>
                <div className="mt-3">
                  <div className="flex justify-between text-sm text-gray-600 dark:text-gray-400 mb-1">
                    <span>Storage:</span>
                    <span className="font-medium">
                      {formatBytes(vm.current_usage)} / {formatBytes(vm.quota_limit)}
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 dark:bg-gray-600 rounded-full h-2">
                    <div
                      className="bg-blue-600 h-2 rounded-full transition-all"
                      style={{
                        width: `${Math.min((vm.current_usage / vm.quota_limit) * 100, 100)}%`,
                      }}
                    />
                  </div>
                </div>
                {vm.running && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectVM(vm);
                    }}
                    className="mt-3 w-full px-3 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors text-sm"
                  >
                    Open VM
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {showCreateModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white dark:bg-gray-800 rounded-lg p-6 w-full max-w-md">
              <h2 className="text-2xl font-bold mb-4 text-gray-900 dark:text-white">
                Create New VM
              </h2>
              <form onSubmit={handleCreateVM}>
                <div className="mb-4">
                  <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">
                    VM Name
                  </label>
                  <input
                    type="text"
                    value={vmName}
                    onChange={(e) => setVmName(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    placeholder="Enter VM name"
                    required
                  />
                </div>
                <div className="mb-4">
                  <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">
                    Username
                  </label>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    placeholder="Enter username"
                    required
                  />
                </div>
                <div className="mb-4">
                  <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">
                    Password
                  </label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    placeholder="Enter password"
                    required
                  />
                </div>
                {error && (
                  <div className="mb-4 p-3 bg-red-100 dark:bg-red-900 border border-red-400 rounded-lg">
                    <p className="text-red-800 dark:text-red-200 text-sm">{error}</p>
                  </div>
                )}
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setShowCreateModal(false);
                      setError('');
                      setVmName('');
                      setUsername('');
                      setPassword('');
                    }}
                    className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    Create VM
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

