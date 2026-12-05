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
  MenuItem,
  Grid,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert,
  Tooltip,
  Stack,
  CircularProgress,
} from '@mui/material';
import VisibilityIcon from '@mui/icons-material/Visibility';
import DeleteIcon from '@mui/icons-material/Delete';
import WebhookIcon from '@mui/icons-material/Webhook';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import RefreshIcon from '@mui/icons-material/Refresh';
import api from '../../services/api';
import BackButton from '../../components/common/BackButton';
import DocumentViewerModal from '../../components/common/DocumentViewerModal';

const STATUS_CONFIG = {
  pending: { label: 'Pending', bg: '#FEF3C7', color: '#92400E' },
  under_review: { label: 'Under Review', bg: '#DBEAFE', color: '#1E40AF' },
  approved: { label: 'Approved', bg: '#DCFCE7', color: '#166534' },
  rejected: { label: 'Rejected', bg: '#FEE2E2', color: '#991B1B' },
};

function formatFileSize(bytes) {
  if (!bytes) return '';
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(0)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export default function EditorialApplicationsPage() {
  const [applications, setApplications] = useState([]);
  const [summary, setSummary] = useState({ total: 0, pending: 0, under_review: 0, approved: 0, rejected: 0 });
  const [publications, setPublications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Filters
  const [search, setSearch] = useState('');
  const [publicationFilter, setPublicationFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Detail & Review modal
  const [selectedApp, setSelectedApp] = useState(null);
  const [reviewStatus, setReviewStatus] = useState('pending');
  const [reviewNotes, setReviewNotes] = useState('');
  const [savingReview, setSavingReview] = useState(false);

  // Webhook setup modal
  const [webhookModalOpen, setWebhookModalOpen] = useState(false);
  const [copiedKey, setCopiedKey] = useState('');
  const [viewerDoc, setViewerDoc] = useState({ open: false, url: '', fileName: '' });

  const webhookUrl = `${(api.defaults.baseURL || '/api').replace(/\/$/, '')}/editorial-applications/webhook`;

  const sampleFormDataSnippet = `const formData = new FormData();
formData.append('publicationName', 'International Journal of AI & Cybersecurity');
formData.append('publicationType', 'journal'); // or 'conference'
formData.append('sourceSite', window.location.origin);
formData.append('fullName', formValues.fullName);
formData.append('institutionalEmail', formValues.institutionalEmail);
formData.append('organization', formValues.organization);
formData.append('preferredRole', formValues.preferredRole);
formData.append('researchDisciplines', formValues.researchDisciplines);
formData.append('resume', resumeFile); // PDF / DOC / DOCX file (max 10 MB)

const res = await fetch('${webhookUrl}', {
  method: 'POST',
  headers: {
    'x-webhook-secret': 'YOUR_EDITORIAL_WEBHOOK_SECRET',
  },
  body: formData,
});`;

  const fetchApplications = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (publicationFilter) params.publicationName = publicationFilter;
      if (typeFilter) params.publicationType = typeFilter;
      if (statusFilter) params.status = statusFilter;

      const res = await api.get('/editorial-applications', { params });
      setApplications(res.data.applications || []);
      setSummary(res.data.summary || { total: 0, pending: 0, under_review: 0, approved: 0, rejected: 0 });
      setPublications(res.data.publications || []);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load editorial applications.');
    } finally {
      setLoading(false);
    }
  }, [search, publicationFilter, typeFilter, statusFilter]);

  useEffect(() => {
    fetchApplications();
  }, [fetchApplications]);

  const handleOpenDetail = (app) => {
    setSelectedApp(app);
    setReviewStatus(app.status || 'pending');
    setReviewNotes(app.review_notes || '');
  };

  const handleViewResume = async (app) => {
    try {
      setError('');
      const res = await api.get(`/editorial-applications/${app.id}/resume`);
      if (res.data?.downloadUrl) {
        setViewerDoc({
          open: true,
          url: res.data.downloadUrl,
          fileName: res.data.fileName || app.resume_file_name || 'Resume.pdf',
        });
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load Resume / CV.');
    }
  };

  const handleSaveReview = async () => {
    if (!selectedApp) return;
    try {
      setSavingReview(true);
      setError('');
      await api.patch(`/editorial-applications/${selectedApp.id}/status`, {
        status: reviewStatus,
        reviewNotes,
      });
      setSuccessMsg(`Updated application for ${selectedApp.full_name} to "${reviewStatus}".`);
      setSelectedApp(null);
      fetchApplications();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update application status.');
    } finally {
      setSavingReview(false);
    }
  };

  const handleDelete = async (app) => {
    if (!window.confirm(`Delete editorial application from ${app.full_name} (${app.publication_name})?`)) {
      return;
    }
    try {
      setError('');
      await api.delete(`/editorial-applications/${app.id}`);
      setSuccessMsg(`Deleted application from ${app.full_name}.`);
      fetchApplications();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to delete application.');
    }
  };

  const handleCopy = (text, key) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(''), 2000);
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
              Editorial Board Applications
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Applications and Resume/CV files received via external journal &amp; conference webhooks
            </Typography>
          </Box>
        </Box>

        <Stack direction="row" spacing={1.5}>
          <Button
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={fetchApplications}
            disabled={loading}
          >
            Refresh
          </Button>
          <Button
            variant="contained"
            startIcon={<WebhookIcon />}
            onClick={() => setWebhookModalOpen(true)}
            sx={{ backgroundColor: '#123B32', '&:hover': { backgroundColor: '#0E2E27' } }}
          >
            Webhook Setup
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
        {[
          { label: 'Total Applications', value: summary.total, color: '#123B32' },
          { label: 'Pending Review', value: summary.pending, color: '#92400E' },
          { label: 'Under Review', value: summary.under_review, color: '#1E40AF' },
          { label: 'Approved', value: summary.approved, color: '#166534' },
          { label: 'Rejected', value: summary.rejected, color: '#991B1B' },
        ].map((card) => (
          <Grid item xs={6} sm={4} md={2.4} key={card.label}>
            <Card>
              <CardContent sx={{ py: 2 }}>
                <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                  {card.label}
                </Typography>
                <Typography variant="h4" sx={{ fontWeight: 800, color: card.color, mt: 0.5 }}>
                  {card.value ?? 0}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Filters */}
      <Card sx={{ mb: 3, p: 2 }}>
        <Grid container spacing={2}>
          <Grid item xs={12} md={4}>
            <TextField
              fullWidth
              size="small"
              label="Search applicant, email, organization, discipline..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </Grid>
          <Grid item xs={12} sm={4} md={3}>
            <TextField
              select
              fullWidth
              size="small"
              label="Journal / Conference"
              value={publicationFilter}
              onChange={(e) => setPublicationFilter(e.target.value)}
            >
              <MenuItem value="">All Journals &amp; Conferences</MenuItem>
              {publications.map((p) => (
                <MenuItem key={`${p.publication_type}-${p.publication_name}`} value={p.publication_name}>
                  {p.publication_name} ({p.count})
                </MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid item xs={6} sm={4} md={2.5}>
            <TextField
              select
              fullWidth
              size="small"
              label="Type"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
            >
              <MenuItem value="">All Types</MenuItem>
              <MenuItem value="journal">Journal</MenuItem>
              <MenuItem value="conference">Conference</MenuItem>
            </TextField>
          </Grid>
          <Grid item xs={6} sm={4} md={2.5}>
            <TextField
              select
              fullWidth
              size="small"
              label="Status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <MenuItem value="">All Statuses</MenuItem>
              <MenuItem value="pending">Pending</MenuItem>
              <MenuItem value="under_review">Under Review</MenuItem>
              <MenuItem value="approved">Approved</MenuItem>
              <MenuItem value="rejected">Rejected</MenuItem>
            </TextField>
          </Grid>
        </Grid>
      </Card>

      {/* Applications Table */}
      <Card sx={{ p: 1 }}>
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Applicant</TableCell>
                <TableCell>Journal / Conference</TableCell>
                <TableCell>Preferred Role</TableCell>
                <TableCell>Resume / CV</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Submitted</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 5 }}>
                    <CircularProgress size={28} />
                  </TableCell>
                </TableRow>
              ) : applications.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 5, color: 'text.secondary' }}>
                    No editorial board applications found.
                  </TableCell>
                </TableRow>
              ) : (
                applications.map((app) => {
                  const statusMeta = STATUS_CONFIG[app.status] || STATUS_CONFIG.pending;
                  return (
                    <TableRow key={app.id} hover>
                      <TableCell>
                        <Typography variant="body2" sx={{ fontWeight: 700 }}>
                          {app.full_name}
                        </Typography>
                        <Typography variant="caption" color="text.secondary" display="block">
                          {app.institutional_email}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {app.organization}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                          {app.publication_name}
                        </Typography>
                        <Chip
                          label={app.publication_type === 'conference' ? 'Conference' : 'Journal'}
                          size="small"
                          sx={{
                            mt: 0.5,
                            height: 20,
                            fontSize: '0.7rem',
                            fontWeight: 700,
                            backgroundColor: app.publication_type === 'conference' ? '#F3E8FF' : '#ECFDF5',
                            color: app.publication_type === 'conference' ? '#6B21A8' : '#123B32',
                          }}
                        />
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                          {app.preferred_role}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        {app.resume_s3_key ? (
                          <Button
                            size="small"
                            variant="outlined"
                            startIcon={<VisibilityIcon fontSize="inherit" />}
                            onClick={() => handleViewResume(app)}
                          >
                            View CV {app.resume_file_size ? `(${formatFileSize(app.resume_file_size)})` : ''}
                          </Button>
                        ) : (
                          <Typography variant="caption" color="text.secondary">
                            No file
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={statusMeta.label}
                          size="small"
                          sx={{ fontWeight: 700, backgroundColor: statusMeta.bg, color: statusMeta.color }}
                        />
                      </TableCell>
                      <TableCell sx={{ whiteSpace: 'nowrap', color: 'text.secondary' }}>
                        {new Date(app.created_at).toLocaleDateString()}
                      </TableCell>
                      <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                        <Tooltip title="Review Application">
                          <IconButton size="small" onClick={() => handleOpenDetail(app)}>
                            <VisibilityIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Delete Application">
                          <IconButton size="small" color="error" onClick={() => handleDelete(app)}>
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>

      {/* Detail & Review Modal */}
      <Dialog open={Boolean(selectedApp)} onClose={() => setSelectedApp(null)} maxWidth="sm" fullWidth>
        {selectedApp && (
          <>
            <DialogTitle sx={{ fontWeight: 800 }}>
              Editorial Application — {selectedApp.full_name}
            </DialogTitle>
            <DialogContent dividers>
              <Stack spacing={2}>
                <Box>
                  <Typography variant="caption" color="text.secondary">
                    Journal / Conference
                  </Typography>
                  <Typography variant="body1" sx={{ fontWeight: 700 }}>
                    {selectedApp.publication_name} ({selectedApp.publication_type})
                  </Typography>
                  {selectedApp.source_site && (
                    <Typography variant="caption" color="text.secondary">
                      Source: {selectedApp.source_site}
                    </Typography>
                  )}
                </Box>

                <Grid container spacing={2}>
                  <Grid item xs={12} sm={6}>
                    <Typography variant="caption" color="text.secondary">
                      Institutional Email
                    </Typography>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      {selectedApp.institutional_email}
                    </Typography>
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <Typography variant="caption" color="text.secondary">
                      University / Organization
                    </Typography>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      {selectedApp.organization}
                    </Typography>
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <Typography variant="caption" color="text.secondary">
                      Preferred Role
                    </Typography>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      {selectedApp.preferred_role}
                    </Typography>
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <Typography variant="caption" color="text.secondary">
                      Resume / CV (R2 Bucket)
                    </Typography>
                    <Box sx={{ mt: 0.5 }}>
                      {selectedApp.resume_s3_key ? (
                        <Button
                          size="small"
                          variant="outlined"
                          startIcon={<VisibilityIcon />}
                          onClick={() => handleViewResume(selectedApp)}
                        >
                          View {selectedApp.resume_file_name || 'CV'}{' '}
                          {selectedApp.resume_file_size ? `(${formatFileSize(selectedApp.resume_file_size)})` : ''}
                        </Button>
                      ) : (
                        <Typography variant="caption" color="text.secondary">
                          No file uploaded
                        </Typography>
                      )}
                    </Box>
                  </Grid>
                </Grid>

                <Box>
                  <Typography variant="caption" color="text.secondary">
                    Research Disciplines &amp; Google Scholar / ORCID
                  </Typography>
                  <Typography
                    variant="body2"
                    sx={{ mt: 0.5, p: 1.5, borderRadius: 1.5, backgroundColor: '#F8FAFC', whiteSpace: 'pre-wrap' }}
                  >
                    {selectedApp.research_disciplines}
                  </Typography>
                </Box>

                <TextField
                  select
                  fullWidth
                  size="small"
                  label="Application Status"
                  value={reviewStatus}
                  onChange={(e) => setReviewStatus(e.target.value)}
                >
                  <MenuItem value="pending">Pending</MenuItem>
                  <MenuItem value="under_review">Under Review</MenuItem>
                  <MenuItem value="approved">Approved</MenuItem>
                  <MenuItem value="rejected">Rejected</MenuItem>
                </TextField>

                <TextField
                  fullWidth
                  multiline
                  rows={3}
                  size="small"
                  label="Review Notes (Internal)"
                  value={reviewNotes}
                  onChange={(e) => setReviewNotes(e.target.value)}
                />
              </Stack>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setSelectedApp(null)}>Cancel</Button>
              <Button
                variant="contained"
                onClick={handleSaveReview}
                disabled={savingReview}
                sx={{ backgroundColor: '#123B32', '&:hover': { backgroundColor: '#0E2E27' } }}
              >
                {savingReview ? 'Saving...' : 'Save Decision'}
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>

      {/* Webhook Setup Modal */}
      <Dialog open={webhookModalOpen} onClose={() => setWebhookModalOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle sx={{ fontWeight: 800 }}>External Site Webhook Integration (File Upload)</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2}>
            <Typography variant="body2" color="text.secondary">
              Configure your external journal or conference website to send a <code>multipart/form-data</code>{' '}
              <code>POST</code> request with the applicant&apos;s Resume/CV file to this endpoint:
            </Typography>

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <TextField fullWidth size="small" value={webhookUrl} InputProps={{ readOnly: true }} />
              <Button
                variant="outlined"
                startIcon={<ContentCopyIcon />}
                onClick={() => handleCopy(webhookUrl, 'url')}
              >
                {copiedKey === 'url' ? 'Copied' : 'Copy'}
              </Button>
            </Box>

            <Alert severity="info">
              If <code>EDITORIAL_WEBHOOK_SECRET</code> is set on your backend, include header{' '}
              <code>x-webhook-secret: YOUR_SECRET</code>. Do not set <code>Content-Type</code> manually when using{' '}
              <code>FormData</code>.
            </Alert>

            <Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                  JavaScript FormData Example
                </Typography>
                <Button
                  size="small"
                  startIcon={<ContentCopyIcon />}
                  onClick={() => handleCopy(sampleFormDataSnippet, 'payload')}
                >
                  {copiedKey === 'payload' ? 'Copied' : 'Copy Code'}
                </Button>
              </Box>
              <Box
                component="pre"
                sx={{
                  p: 2,
                  borderRadius: 1.5,
                  backgroundColor: '#0F172A',
                  color: '#E2E8F0',
                  fontSize: '0.8rem',
                  overflowX: 'auto',
                  m: 0,
                }}
              >
                {sampleFormDataSnippet}
              </Box>
            </Box>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setWebhookModalOpen(false)}>Close</Button>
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
