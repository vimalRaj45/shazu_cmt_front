import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  Button,
  IconButton,
  TextField,
  Grid,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert,
  Tooltip,
  Stack,
  Checkbox,
  Breadcrumbs,
  Link,
  CircularProgress,
} from '@mui/material';
import FolderIcon from '@mui/icons-material/Folder';
import InsertDriveFileIcon from '@mui/icons-material/InsertDriveFile';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import DownloadIcon from '@mui/icons-material/Download';
import VisibilityIcon from '@mui/icons-material/Visibility';
import DriveFileRenameOutlineIcon from '@mui/icons-material/DriveFileRenameOutline';
import SwapHorizIcon from '@mui/icons-material/SwapHoriz';
import DeleteIcon from '@mui/icons-material/Delete';
import RefreshIcon from '@mui/icons-material/Refresh';
import api from '../../services/api';
import BackButton from '../../components/common/BackButton';
import DocumentViewerModal from '../../components/common/DocumentViewerModal';

function formatBytes(bytes) {
  if (!bytes) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${(bytes / Math.pow(k, i)).toFixed(i === 0 ? 0 : 2)} ${sizes[i]}`;
}

export default function StorageManagerPage() {
  const [bucket, setBucket] = useState('');
  const [prefix, setPrefix] = useState('');
  const [folders, setFolders] = useState([]);
  const [objects, setObjects] = useState([]);
  const [nextToken, setNextToken] = useState(null);
  const [isTruncated, setIsTruncated] = useState(false);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Selection for bulk delete
  const [selectedKeys, setSelectedKeys] = useState([]);

  // Upload modal
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadPrefix, setUploadPrefix] = useState('');
  const [uploadFiles, setUploadFiles] = useState([]);
  const [uploading, setUploading] = useState(false);

  // Rename / Move modal
  const [renameTarget, setRenameTarget] = useState(null);
  const [newKeyInput, setNewKeyInput] = useState('');
  const [renaming, setRenaming] = useState(false);

  // Replace modal
  const [replaceTarget, setReplaceTarget] = useState(null);
  const [replaceFile, setReplaceFile] = useState(null);
  const [replacing, setReplacing] = useState(false);

  // Document viewer modal
  const [viewerDoc, setViewerDoc] = useState({ open: false, url: '', fileName: '' });

  const fetchObjects = useCallback(
    async (continuationToken = '', append = false) => {
      try {
        setLoading(true);
        setError('');
        const params = { prefix, search: search.trim() };
        if (continuationToken) params.continuationToken = continuationToken;

        const res = await api.get('/storage/objects', { params });
        setBucket(res.data.bucket || '');
        setFolders(res.data.folders || []);
        setObjects((prev) => (append ? [...prev, ...(res.data.objects || [])] : res.data.objects || []));
        setIsTruncated(Boolean(res.data.isTruncated));
        setNextToken(res.data.nextContinuationToken || null);
        if (!append) setSelectedKeys([]);
      } catch (err) {
        setError(err.response?.data?.error || 'Failed to load R2 bucket contents.');
      } finally {
        setLoading(false);
      }
    },
    [prefix, search]
  );

  useEffect(() => {
    fetchObjects();
  }, [fetchObjects]);

  const handleViewDoc = async (obj) => {
    try {
      setError('');
      const res = await api.get('/storage/download', { params: { key: obj.key } });
      if (res.data?.downloadUrl) {
        setViewerDoc({
          open: true,
          url: res.data.downloadUrl,
          fileName: obj.fileName || res.data.fileName || 'Document',
        });
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to open document preview.');
    }
  };

  const handleDownload = async (key) => {
    try {
      setError('');
      const res = await api.get('/storage/download', { params: { key } });
      if (res.data?.downloadUrl) {
        window.open(res.data.downloadUrl, '_blank', 'noopener,noreferrer');
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to generate download URL.');
    }
  };

  const handleUploadSubmit = async () => {
    if (uploadFiles.length === 0) return;
    try {
      setUploading(true);
      setError('');
      const formData = new FormData();
      formData.append('prefix', uploadPrefix);
      for (const f of uploadFiles) {
        formData.append('files', f);
      }
      const res = await api.post('/storage/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setSuccessMsg(res.data?.message || 'Uploaded successfully.');
      setUploadOpen(false);
      setUploadFiles([]);
      fetchObjects();
    } catch (err) {
      setError(err.response?.data?.error || 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleRenameSubmit = async () => {
    if (!renameTarget || !newKeyInput.trim()) return;
    try {
      setRenaming(true);
      setError('');
      await api.put('/storage/rename', {
        oldKey: renameTarget.key,
        newKey: newKeyInput.trim(),
      });
      setSuccessMsg(`Renamed "${renameTarget.key}" to "${newKeyInput.trim()}".`);
      setRenameTarget(null);
      fetchObjects();
    } catch (err) {
      setError(err.response?.data?.error || 'Rename/Move failed.');
    } finally {
      setRenaming(false);
    }
  };

  const handleReplaceSubmit = async () => {
    if (!replaceTarget || !replaceFile) return;
    try {
      setReplacing(true);
      setError('');
      const formData = new FormData();
      formData.append('key', replaceTarget.key);
      formData.append('file', replaceFile);
      await api.put('/storage/replace', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setSuccessMsg(`Replaced "${replaceTarget.key}" successfully.`);
      setReplaceTarget(null);
      setReplaceFile(null);
      fetchObjects();
    } catch (err) {
      setError(err.response?.data?.error || 'Replace failed.');
    } finally {
      setReplacing(false);
    }
  };

  const handleDeleteSingle = async (obj) => {
    const warn = obj.linked
      ? `WARNING: This file is linked to a ${obj.linked.type === 'submission' ? 'paper submission' : 'editorial application'}. Delete "${obj.key}" from R2?`
      : `Delete "${obj.key}" from R2?`;
    if (!window.confirm(warn)) return;

    try {
      setError('');
      await api.delete('/storage/object', { params: { key: obj.key } });
      setSuccessMsg(`Deleted "${obj.key}" from R2.`);
      fetchObjects();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to delete object.');
    }
  };

  const handleBulkDelete = async () => {
    if (selectedKeys.length === 0) return;
    if (!window.confirm(`Permanently delete ${selectedKeys.length} selected object(s) from R2?`)) return;

    try {
      setError('');
      const res = await api.post('/storage/bulk-delete', { keys: selectedKeys });
      setSuccessMsg(res.data?.message || `Deleted ${selectedKeys.length} object(s).`);
      fetchObjects();
    } catch (err) {
      setError(err.response?.data?.error || 'Bulk delete failed.');
    }
  };

  const totalSize = objects.reduce((acc, o) => acc + (o.size || 0), 0);
  const pathParts = prefix ? prefix.replace(/\/$/, '').split('/') : [];

  const toggleSelectAll = (checked) => {
    setSelectedKeys(checked ? objects.map((o) => o.key) : []);
  };

  const toggleSelectOne = (key) => {
    setSelectedKeys((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
  };

  return (
    <Box sx={{ pb: 4 }}>
      {/* Header */}
      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 2,
          mb: 3,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <BackButton fallbackUrl="/dashboard" />
          <Box>
            <Typography variant="h4" sx={{ fontWeight: 800 }}>
              R2 / S3 Storage Manager
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Full Admin CRUD for Cloudflare R2 bucket {bucket ? `(${bucket})` : ''}
            </Typography>
          </Box>
        </Box>

        <Stack direction="row" spacing={1.5}>
          {selectedKeys.length > 0 && (
            <Button
              variant="contained"
              color="error"
              startIcon={<DeleteIcon />}
              onClick={handleBulkDelete}
            >
              Delete Selected ({selectedKeys.length})
            </Button>
          )}
          <Button variant="outlined" startIcon={<RefreshIcon />} onClick={() => fetchObjects()} disabled={loading}>
            Refresh
          </Button>
          <Button
            variant="contained"
            startIcon={<CloudUploadIcon />}
            onClick={() => {
              setUploadPrefix(prefix.replace(/\/$/, ''));
              setUploadOpen(true);
            }}
            sx={{ backgroundColor: '#123B32', '&:hover': { backgroundColor: '#0E2E27' } }}
          >
            Upload File(s)
          </Button>
        </Stack>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
          {error}
        </Alert>
      )}
      {successMsg && (
        <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccessMsg('')}>
          {successMsg}
        </Alert>
      )}

      {/* Summary Cards */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={4}>
          <Card>
            <CardContent sx={{ py: 2 }}>
              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                Bucket Name
              </Typography>
              <Typography variant="h6" sx={{ fontWeight: 800, color: '#123B32', mt: 0.5 }}>
                {bucket || '—'}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={6} sm={4}>
          <Card>
            <CardContent sx={{ py: 2 }}>
              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                Objects in View
              </Typography>
              <Typography variant="h5" sx={{ fontWeight: 800, color: '#1E40AF', mt: 0.5 }}>
                {objects.length} {folders.length > 0 ? `(+${folders.length} folders)` : ''}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={6} sm={4}>
          <Card>
            <CardContent sx={{ py: 2 }}>
              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                Total Size (Current View)
              </Typography>
              <Typography variant="h5" sx={{ fontWeight: 800, color: '#166534', mt: 0.5 }}>
                {formatBytes(totalSize)}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Navigation & Search */}
      <Card sx={{ mb: 3, p: 2 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} md={7}>
            <Breadcrumbs sx={{ mb: 1 }}>
              <Link
                component="button"
                underline="hover"
                color={prefix === '' ? 'text.primary' : 'inherit'}
                sx={{ fontWeight: 700 }}
                onClick={() => setPrefix('')}
              >
                Root
              </Link>
              {pathParts.map((part, idx) => {
                const targetPrefix = `${pathParts.slice(0, idx + 1).join('/')}/`;
                const isLast = idx === pathParts.length - 1;
                return (
                  <Link
                    key={targetPrefix}
                    component="button"
                    underline="hover"
                    color={isLast ? 'text.primary' : 'inherit'}
                    sx={{ fontWeight: isLast ? 700 : 500 }}
                    onClick={() => setPrefix(targetPrefix)}
                  >
                    {part}
                  </Link>
                );
              })}
            </Breadcrumbs>
            <Stack direction="row" spacing={1} flexWrap="wrap">
              <Chip label="Root" size="small" clickable onClick={() => setPrefix('')} variant={prefix === '' ? 'filled' : 'outlined'} />
              <Chip
                label="conferences/"
                size="small"
                clickable
                onClick={() => setPrefix('conferences/')}
                variant={prefix.startsWith('conferences/') ? 'filled' : 'outlined'}
              />
              <Chip
                label="editorial-applications/"
                size="small"
                clickable
                onClick={() => setPrefix('editorial-applications/')}
                variant={prefix.startsWith('editorial-applications/') ? 'filled' : 'outlined'}
              />
            </Stack>
          </Grid>
          <Grid item xs={12} md={5}>
            <TextField
              fullWidth
              size="small"
              label="Filter files by name or key..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </Grid>
        </Grid>
      </Card>

      {/* Folders & Objects Table */}
      <Card sx={{ p: 1 }}>
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell padding="checkbox">
                  <Checkbox
                    checked={objects.length > 0 && selectedKeys.length === objects.length}
                    indeterminate={selectedKeys.length > 0 && selectedKeys.length < objects.length}
                    onChange={(e) => toggleSelectAll(e.target.checked)}
                  />
                </TableCell>
                <TableCell>Name / Key</TableCell>
                <TableCell>DB Link</TableCell>
                <TableCell>Size</TableCell>
                <TableCell>Last Modified</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading && objects.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 5 }}>
                    <CircularProgress size={28} />
                  </TableCell>
                </TableRow>
              ) : folders.length === 0 && objects.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 5, color: 'text.secondary' }}>
                    This folder is empty.
                  </TableCell>
                </TableRow>
              ) : (
                <>
                  {folders.map((folderPrefix) => (
                    <TableRow key={folderPrefix} hover sx={{ cursor: 'pointer' }} onClick={() => setPrefix(folderPrefix)}>
                      <TableCell padding="checkbox" />
                      <TableCell>
                        <Stack direction="row" spacing={1} alignItems="center">
                          <FolderIcon sx={{ color: '#D97706' }} fontSize="small" />
                          <Typography variant="body2" sx={{ fontWeight: 700 }}>
                            {folderPrefix.replace(prefix, '')}
                          </Typography>
                        </Stack>
                      </TableCell>
                      <TableCell>—</TableCell>
                      <TableCell>Folder</TableCell>
                      <TableCell>—</TableCell>
                      <TableCell align="right">
                        <Button size="small" onClick={() => setPrefix(folderPrefix)}>
                          Open
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}

                  {objects.map((obj) => (
                    <TableRow key={obj.key} hover>
                      <TableCell padding="checkbox">
                        <Checkbox
                          checked={selectedKeys.includes(obj.key)}
                          onChange={() => toggleSelectOne(obj.key)}
                        />
                      </TableCell>
                      <TableCell>
                        <Stack direction="row" spacing={1} alignItems="center">
                          <InsertDriveFileIcon sx={{ color: '#64748B' }} fontSize="small" />
                          <Box>
                            <Typography variant="body2" sx={{ fontWeight: 600 }}>
                              {obj.fileName}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {obj.key}
                            </Typography>
                          </Box>
                        </Stack>
                      </TableCell>
                      <TableCell>
                        {obj.linked ? (
                          <Chip
                            label={obj.linked.type === 'submission' ? `Submission #${obj.linked.entityId}` : `Editorial #${obj.linked.entityId}`}
                            size="small"
                            sx={{ fontWeight: 700, backgroundColor: '#ECFDF5', color: '#123B32' }}
                          />
                        ) : (
                          <Chip label="Unlinked" size="small" variant="outlined" />
                        )}
                      </TableCell>
                      <TableCell sx={{ whiteSpace: 'nowrap' }}>{formatBytes(obj.size)}</TableCell>
                      <TableCell sx={{ whiteSpace: 'nowrap', color: 'text.secondary' }}>
                        {obj.lastModified ? new Date(obj.lastModified).toLocaleString() : '—'}
                      </TableCell>
                      <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                        <Tooltip title="View Document">
                          <IconButton size="small" onClick={() => handleViewDoc(obj)}>
                            <VisibilityIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Download">
                          <IconButton size="small" onClick={() => handleDownload(obj.key)}>
                            <DownloadIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Replace File">
                          <IconButton
                            size="small"
                            onClick={() => {
                              setReplaceTarget(obj);
                              setReplaceFile(null);
                            }}
                          >
                            <SwapHorizIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Rename / Move">
                          <IconButton
                            size="small"
                            onClick={() => {
                              setRenameTarget(obj);
                              setNewKeyInput(obj.key);
                            }}
                          >
                            <DriveFileRenameOutlineIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Delete from R2">
                          <IconButton size="small" color="error" onClick={() => handleDeleteSingle(obj)}>
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                  ))}
                </>
              )}
            </TableBody>
          </Table>
        </TableContainer>

        {isTruncated && nextToken && (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 2 }}>
            <Button variant="outlined" onClick={() => fetchObjects(nextToken, true)} disabled={loading}>
              Load More Objects
            </Button>
          </Box>
        )}
      </Card>

      {/* Upload Modal */}
      <Dialog open={uploadOpen} onClose={() => setUploadOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 800 }}>Upload File(s) to R2</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2}>
            <TextField
              fullWidth
              size="small"
              label="Target Folder Prefix (optional, e.g. conferences/1)"
              value={uploadPrefix}
              onChange={(e) => setUploadPrefix(e.target.value)}
            />
            <Button variant="outlined" component="label">
              Choose File(s)
              <input
                type="file"
                multiple
                hidden
                onChange={(e) => setUploadFiles(Array.from(e.target.files || []))}
              />
            </Button>
            {uploadFiles.length > 0 && (
              <Typography variant="body2" color="text.secondary">
                Selected: {uploadFiles.map((f) => `${f.name} (${formatBytes(f.size)})`).join(', ')}
              </Typography>
            )}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setUploadOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            onClick={handleUploadSubmit}
            disabled={uploading || uploadFiles.length === 0}
            sx={{ backgroundColor: '#123B32', '&:hover': { backgroundColor: '#0E2E27' } }}
          >
            {uploading ? 'Uploading...' : 'Upload'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Rename / Move Modal */}
      <Dialog open={Boolean(renameTarget)} onClose={() => setRenameTarget(null)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 800 }}>Rename / Move R2 Object</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2}>
            <Typography variant="caption" color="text.secondary">
              Current Key: {renameTarget?.key}
            </Typography>
            <TextField
              fullWidth
              size="small"
              label="New Object Key (path/filename)"
              value={newKeyInput}
              onChange={(e) => setNewKeyInput(e.target.value)}
            />
            {renameTarget?.linked && (
              <Alert severity="info">
                Linked database records will automatically be updated to point to the new key.
              </Alert>
            )}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRenameTarget(null)}>Cancel</Button>
          <Button
            variant="contained"
            onClick={handleRenameSubmit}
            disabled={renaming || !newKeyInput.trim()}
            sx={{ backgroundColor: '#123B32', '&:hover': { backgroundColor: '#0E2E27' } }}
          >
            {renaming ? 'Saving...' : 'Rename / Move'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Replace File Modal */}
      <Dialog open={Boolean(replaceTarget)} onClose={() => setReplaceTarget(null)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 800 }}>Replace R2 Object In-Place</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2}>
            <Typography variant="caption" color="text.secondary">
              Target Key: {replaceTarget?.key}
            </Typography>
            <Button variant="outlined" component="label">
              Select Replacement File
              <input
                type="file"
                hidden
                onChange={(e) => setReplaceFile((e.target.files && e.target.files[0]) || null)}
              />
            </Button>
            {replaceFile && (
              <Typography variant="body2" color="text.secondary">
                New File: {replaceFile.name} ({formatBytes(replaceFile.size)})
              </Typography>
            )}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setReplaceTarget(null)}>Cancel</Button>
          <Button
            variant="contained"
            onClick={handleReplaceSubmit}
            disabled={replacing || !replaceFile}
            sx={{ backgroundColor: '#123B32', '&:hover': { backgroundColor: '#0E2E27' } }}
          >
            {replacing ? 'Replacing...' : 'Replace File'}
          </Button>
        </DialogActions>
      </Dialog>

      <DocumentViewerModal
        open={viewerDoc.open}
        url={viewerDoc.url}
        fileName={viewerDoc.fileName}
        onClose={() => setViewerDoc({ open: false, url: '', fileName: '' })}
      />
    </Box>
  );
}
