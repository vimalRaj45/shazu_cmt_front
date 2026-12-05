import React, { useState, useEffect } from 'react';
import {
  Box,
  Grid,
  Card,
  CardContent,
  Typography,
  Chip,
  Button,
  Divider,
  Paper,
  List,
  ListItem,
  ListItemText,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert,
  CircularProgress,
  Rating,
  Snackbar,
  IconButton,
  Tooltip,
  MenuItem,
} from '@mui/material';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { TableSkeleton, EmptyState } from '../../components/common/LoadingState';
import BackButton from '../../components/common/BackButton';
import ConfirmModal from '../../components/common/ConfirmModal';
import DocumentViewerModal from '../../components/common/DocumentViewerModal';
import api from '../../services/api';

const STATUS_CHIPS = {
  submitted: { label: 'Submitted', color: '#1565C0', bg: '#E3F2FD' },
  under_review: { label: 'Under Review', color: '#0288D1', bg: '#E1F5FE' },
  revision_required: { label: 'Revision Required', color: '#B45309', bg: '#FEF3C7' },
  accepted: { label: 'Accepted', color: '#15803D', bg: '#DCFCE7' },
  rejected: { label: 'Rejected', color: '#64748B', bg: '#F1F5F9' },
  camera_ready_pending: { label: 'Camera-Ready Pending', color: '#1D4ED8', bg: '#DBEAFE' },
  camera_ready_approved: { label: 'Camera-Ready Approved', color: '#047857', bg: '#D1FAE5' },
};

export default function SubmissionDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [submission, setSubmission] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });

  // Revision Modal State
  const [openRevisionModal, setOpenRevisionModal] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editAbstract, setEditAbstract] = useState('');
  const [editKeywords, setEditKeywords] = useState([]);
  const [keywordInput, setKeywordInput] = useState('');
  const [rebuttalNotes, setRebuttalNotes] = useState('');
  const [revisionFile, setRevisionFile] = useState(null);
  const [openRevisionSuccessModal, setOpenRevisionSuccessModal] = useState(false);
  const [submittingRevision, setSubmittingRevision] = useState(false);
  const [revisionError, setRevisionError] = useState('');

  // Edit Paper Metadata & Authors Modal
  const [editPaperModalOpen, setEditPaperModalOpen] = useState(false);
  const [editPaperTitle, setEditPaperTitle] = useState('');
  const [editPaperAbstract, setEditPaperAbstract] = useState('');
  const [editPaperKeywords, setEditPaperKeywords] = useState('');
  const [editPaperAuthors, setEditPaperAuthors] = useState([]);
  const [savingPaperEdit, setSavingPaperEdit] = useState(false);

  // Delete / Withdraw Submission State
  const [deletePaperModalOpen, setDeletePaperModalOpen] = useState(false);
  const [deletingPaper, setDeletingPaper] = useState(false);

  // Status Change Modal (Admin / Chair)
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [statusValue, setStatusValue] = useState('');
  const [statusNotes, setStatusNotes] = useState('');
  const [savingStatus, setSavingStatus] = useState(false);

  const fetchSubmission = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/submissions/${id}`);
      const subData = res.data.submission;
      setSubmission(subData);
      setEditTitle(subData.title || '');
      setEditAbstract(subData.abstract || '');
      setEditKeywords(subData.keywords || []);
    } catch (err) {
      console.error('Failed to load submission:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchReviews = async () => {
    try {
      setReviewsLoading(true);
      const res = await api.get(`/reviews/submission/${id}`);
      setReviews(res.data.reviews || []);
    } catch (err) {
      console.error('Failed to load reviews:', err);
    } finally {
      setReviewsLoading(false);
    }
  };

  useEffect(() => {
    fetchSubmission();
    fetchReviews();
  }, [id]);

  // Open Edit Paper Modal
  const handleOpenEditPaper = () => {
    if (!submission) return;
    setEditPaperTitle(submission.title || '');
    setEditPaperAbstract(submission.abstract || '');
    setEditPaperKeywords(Array.isArray(submission.keywords) ? submission.keywords.join(', ') : '');
    setEditPaperAuthors(
      submission.authors && submission.authors.length > 0
        ? submission.authors.map((a) => ({ ...a }))
        : [{ name: '', email: '', institution: '', department: '', country: '', is_primary: true, is_corresponding: true }]
    );
    setEditPaperModalOpen(true);
  };

  // Save Edit Paper
  const handleSavePaperEdit = async (e) => {
    e.preventDefault();
    setSavingPaperEdit(true);
    try {
      const keywordsArray = editPaperKeywords
        ? editPaperKeywords.split(',').map((s) => s.trim()).filter(Boolean)
        : [];

      await api.put(`/submissions/${id}`, {
        title: editPaperTitle,
        abstract: editPaperAbstract,
        keywords: keywordsArray,
        authors: editPaperAuthors,
      });

      setSnackbar({ open: true, message: 'Paper details and co-authors updated successfully!', severity: 'success' });
      setEditPaperModalOpen(false);
      fetchSubmission();
    } catch (err) {
      setSnackbar({ open: true, message: err.response?.data?.error || 'Failed to update paper', severity: 'error' });
    } finally {
      setSavingPaperEdit(false);
    }
  };

  // Add / Remove Author Helpers
  const handleAddAuthor = () => {
    setEditPaperAuthors([
      ...editPaperAuthors,
      {
        name: '',
        email: '',
        institution: '',
        department: '',
        country: '',
        is_primary: false,
        is_corresponding: false,
        author_order: editPaperAuthors.length + 1,
      },
    ]);
  };

  const handleRemoveAuthor = (index) => {
    if (editPaperAuthors.length <= 1) return;
    setEditPaperAuthors(editPaperAuthors.filter((_, i) => i !== index));
  };

  const handleAuthorFieldChange = (index, field, value) => {
    const updated = [...editPaperAuthors];
    updated[index][field] = value;
    setEditPaperAuthors(updated);
  };

  // Delete / Withdraw Paper
  const handleDeletePaper = async () => {
    setDeletingPaper(true);
    try {
      await api.delete(`/submissions/${id}`);
      setSnackbar({ open: true, message: 'Submission deleted / withdrawn successfully.', severity: 'success' });
      setDeletePaperModalOpen(false);
      setTimeout(() => {
        navigate(user?.role === 'admin' || user?.role === 'chair' ? '/chair/submissions' : '/my-submissions');
      }, 800);
    } catch (err) {
      setSnackbar({ open: true, message: err.response?.data?.error || 'Failed to delete submission', severity: 'error' });
      setDeletingPaper(false);
    }
  };

  // Update Status
  const handleUpdateStatus = async (e) => {
    e.preventDefault();
    if (!statusValue) return;
    setSavingStatus(true);
    try {
      await api.patch(`/submissions/${id}/status`, {
        status: statusValue,
        notes: statusNotes,
      });
      setSnackbar({ open: true, message: `Submission status updated to "${statusValue.replace(/_/g, ' ')}"`, severity: 'success' });
      setStatusModalOpen(false);
      setStatusNotes('');
      fetchSubmission();
    } catch (err) {
      setSnackbar({ open: true, message: err.response?.data?.error || 'Failed to update status', severity: 'error' });
    } finally {
      setSavingStatus(false);
    }
  };

  // File Delete Modal State
  const [deleteConfirmModal, setDeleteConfirmModal] = useState({ open: false, file: null });
  const [deletingFile, setDeletingFile] = useState(false);

  const handleDeleteFile = async () => {
    if (!deleteConfirmModal.file) return;
    const targetFile = deleteConfirmModal.file;
    setDeletingFile(true);
    try {
      await api.delete(`/submissions/files/${targetFile.id}`);
      setSnackbar({
        open: true,
        message: `File "${targetFile.file_name}" deleted permanently from storage.`,
        severity: 'success',
      });
      // Instantly remove from local submission files state
      setSubmission((prev) => (prev ? { ...prev, files: (prev.files || []).filter((f) => f.id !== targetFile.id) } : prev));
      setDeleteConfirmModal({ open: false, file: null });
      fetchSubmission();
    } catch (err) {
      if (err.response?.status === 404) {
        // If file already removed on server, clean up UI
        setSubmission((prev) => (prev ? { ...prev, files: (prev.files || []).filter((f) => f.id !== targetFile.id) } : prev));
        setSnackbar({
          open: true,
          message: 'File was already removed from storage.',
          severity: 'info',
        });
        setDeleteConfirmModal({ open: false, file: null });
      } else {
        setSnackbar({
          open: true,
          message: err.response?.data?.error || 'Failed to delete file',
          severity: 'error',
        });
      }
    } finally {
      setDeletingFile(false);
    }
  };

  const [viewerDoc, setViewerDoc] = useState({ open: false, url: '', fileName: '' });

  const handleDownload = async (file) => {
    try {
      const res = await api.get(`/submissions/files/${file.id}/download`);
      const url = res.data.downloadUrl || res.data.publicUrl;
      if (url) {
        setViewerDoc({
          open: true,
          url,
          fileName: res.data.fileName || file.file_name || 'Document.pdf',
        });
      }
    } catch (err) {
      setSnackbar({ open: true, message: 'Failed to open document', severity: 'error' });
    }
  };

  const handleAddKeyword = (e) => {
    if ((e.key === 'Enter' || e.key === ',') && keywordInput.trim()) {
      e.preventDefault();
      const kw = keywordInput.trim().replace(/,$/, '');
      if (!editKeywords.includes(kw)) {
        setEditKeywords([...editKeywords, kw]);
        setKeywordInput('');
      }
    }
  };

  const handleRemoveKeyword = (kwToRemove) => {
    setEditKeywords(editKeywords.filter((k) => k !== kwToRemove));
  };

  const handleSubmitRevision = async (e) => {
    e.preventDefault();
    if (!revisionFile) {
      setRevisionError('Please select a revised manuscript PDF file');
      return;
    }
    if (revisionFile.size > 10 * 1024 * 1024) {
      setRevisionError('Selected revision file exceeds the 10MB limit. Please upload a smaller file.');
      return;
    }
    setRevisionError('');
    setSubmittingRevision(true);

    try {
      // 1. Update metadata if changed
      await api.put(`/submissions/${id}`, {
        title: editTitle,
        abstract: editAbstract,
        keywords: editKeywords,
      });

      // 2. Upload revised manuscript PDF + rebuttal notes
      const formData = new FormData();
      formData.append('fileType', 'revision');
      formData.append('rebuttalNotes', rebuttalNotes || '');
      formData.append('file', revisionFile);

      await api.post(`/submissions/${id}/upload-file?fileType=revision`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setOpenRevisionModal(false);
      setRevisionFile(null);
      setRebuttalNotes('');
      setOpenRevisionSuccessModal(true);
      await fetchSubmission();
      await fetchReviews();
    } catch (err) {
      setRevisionError(err.response?.data?.error || 'Failed to submit revision. Please try again.');
    } finally {
      setSubmittingRevision(false);
    }
  };

  if (loading) {
    return (
      <Box sx={{ p: 4 }}>
        <TableSkeleton rows={4} columns={4} />
      </Box>
    );
  }

  if (!submission) {
    return (
      <Box sx={{ p: 4, textAlign: 'center' }}>
        <Typography variant="h6">Submission not found</Typography>
        <Button sx={{ mt: 2 }} variant="outlined" onClick={() => navigate(-1)}>
          Go Back
        </Button>
      </Box>
    );
  }

  const statusInfo = STATUS_CHIPS[submission.status] || { label: submission.status, color: '#1565C0', bg: '#E3F2FD' };
  const isAuthor = submission.corresponding_author_id === user?.id || user?.role === 'admin';
  const isRevisionRequired = submission.status === 'revision_required';
  const isPrivileged = user?.role === 'admin' || user?.role === 'chair';
  const isApproved = ['accepted', 'camera_ready_pending', 'camera_ready_approved'].includes(submission.status) || submission.decision === 'accept';
  const canDeletePaper = isPrivileged || (!isApproved && isAuthor);

  return (
    <Box sx={{ pb: 6 }}>
      {/* Header Info */}
      <Box sx={{ mb: 2.5 }}>
        <BackButton fallbackUrl="/my-submissions" label="Back to Submissions" />
      </Box>

      <Paper
        elevation={0}
        sx={{
          p: 3.5,
          mb: 3.5,
          border: '1px solid #E2E8F0',
          borderRadius: 1.5,
          backgroundColor: '#FFFFFF',
        }}
      >
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 2 }}>
          <Box sx={{ maxWidth: 780 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1.5, flexWrap: 'wrap' }}>
              <Chip
                label={submission.submission_number}
                sx={{ fontWeight: 800, backgroundColor: '#EFF6FF', color: '#1565C0', border: '1px solid #BFDBFE' }}
              />
              <Chip
                label={statusInfo.label}
                sx={{ fontWeight: 700, backgroundColor: statusInfo.bg, color: statusInfo.color }}
              />
              <Chip label={submission.track_name || 'General Track'} size="small" variant="outlined" />
            </Box>
            <Typography variant="h4" sx={{ fontWeight: 800, mb: 1, color: '#0F2942' }}>
              {submission.title}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Conference / Journal: <strong>{submission.conference_name} ({submission.conference_short_name})</strong>
            </Typography>
          </Box>

          <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', alignItems: 'center' }}>
            {/* Approved protection chip for authors */}
            {isAuthor && isApproved && !isPrivileged && (
              <Chip
                icon={<i className="bi bi-shield-check" style={{ color: '#166534' }} />}
                label="Approved for Publication (Protected)"
                size="small"
                sx={{ backgroundColor: '#DCFCE7', color: '#166534', fontWeight: 700 }}
              />
            )}

            {/* Edit Paper Details (Author editable if not accepted, or Admin/Chair) */}
            {(isPrivileged || (!isApproved && isAuthor)) && (
              <Button
                variant="outlined"
                onClick={handleOpenEditPaper}
                startIcon={<i className="bi bi-pencil-square"></i>}
                sx={{ fontWeight: 700 }}
              >
                Edit Paper Details
              </Button>
            )}

            {/* Admin / Chair: Change Status */}
            {isPrivileged && (
              <Button
                variant="outlined"
                color="secondary"
                onClick={() => {
                  setStatusValue(submission.status);
                  setStatusModalOpen(true);
                }}
                startIcon={<i className="bi bi-sliders"></i>}
                sx={{ fontWeight: 700 }}
              >
                Update Status
              </Button>
            )}

            {/* Action Button for Revision */}
            {isAuthor && isRevisionRequired && (
              <Button
                variant="contained"
                color="warning"
                onClick={() => setOpenRevisionModal(true)}
                startIcon={<i className="bi bi-arrow-repeat"></i>}
                sx={{ fontWeight: 700, px: 3, py: 1.25, backgroundColor: '#D97706', '&:hover': { backgroundColor: '#B45309' } }}
              >
                Submit Revised Paper
              </Button>
            )}

            {/* Withdraw / Delete Button (Hidden for Authors once paper is approved) */}
            {canDeletePaper && (
              <Button
                variant="outlined"
                color="error"
                onClick={() => setDeletePaperModalOpen(true)}
                startIcon={<i className="bi bi-trash"></i>}
                sx={{ fontWeight: 700 }}
              >
                {!isPrivileged ? 'Withdraw Paper' : 'Delete Paper'}
              </Button>
            )}
          </Box>
        </Box>
      </Paper>

      {/* Revision Required Callout Alert */}
      {isRevisionRequired && (
        <Alert
          severity="warning"
          sx={{ mb: 3.5, borderRadius: 2.5, border: '1px solid #FDE68A', backgroundColor: '#FEF3C7' }}
          action={
            <Button color="inherit" size="small" sx={{ fontWeight: 700 }} onClick={() => setOpenRevisionModal(true)}>
              Edit & Submit Revision →
            </Button>
          }
        >
          <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#92400E' }}>
            Action Required: Program Committee Requested Revision
          </Typography>
          <Typography variant="body2" sx={{ color: '#78350F', mt: 0.25 }}>
            Please inspect the peer review suggestions and comments below, update your manuscript, and submit your revised PDF along with a point-by-point rebuttal letter.
          </Typography>
          {submission.decision_notes && (
            <Box sx={{ mt: 1, p: 1.5, backgroundColor: 'rgba(255, 255, 255, 0.7)', borderRadius: 1.5 }}>
              <Typography variant="caption" sx={{ fontWeight: 700, color: '#92400E', display: 'block' }}>
                Chair Decision Notes:
              </Typography>
              <Typography variant="body2" sx={{ color: '#78350F' }}>
                {submission.decision_notes}
              </Typography>
            </Box>
          )}
        </Alert>
      )}

      {/* Author Response / Rebuttal Notice (If already submitted) */}
      {submission.rebuttal_notes && (
        <Paper elevation={0} sx={{ p: 2.5, mb: 3.5, border: '1px solid #BBF7D0', backgroundColor: '#F0FDF4', borderRadius: 2.5 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
            <i className="bi bi-chat-left-text-fill text-success"></i>
            <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#166534' }}>
              Author Rebuttal / Response to Reviewers
            </Typography>
          </Box>
          <Typography variant="body2" sx={{ color: '#14532D', whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>
            {submission.rebuttal_notes}
          </Typography>
        </Paper>
      )}

      <Grid container spacing={3}>
        {/* Left Column: Abstract, Keywords & Reviewer Feedback */}
        <Grid item xs={12} md={8}>
          {/* Abstract */}
          <Card sx={{ mb: 3, border: '1px solid #E2E8F0', borderRadius: 2.5 }}>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="h6" sx={{ fontWeight: 700, mb: 1.5, color: '#0F2942' }}>
                Abstract
              </Typography>
              <Typography variant="body2" sx={{ lineHeight: 1.8, color: '#334155', whiteSpace: 'pre-wrap' }}>
                {submission.abstract}
              </Typography>

              <Divider sx={{ my: 2 }} />

              <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1, color: '#0F2942' }}>
                Keywords:
              </Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                {submission.keywords &&
                  submission.keywords.map((kw, i) => (
                    <Chip key={i} label={kw} size="small" sx={{ backgroundColor: '#F1F5F9', fontWeight: 600 }} />
                  ))}
              </Box>
            </CardContent>
          </Card>

              {/* Standard "View Reviews" Questionnaire Section */}
              <Card sx={{ mb: 3, border: '1px solid #E2E8F0', borderRadius: 2.5, overflow: 'hidden' }}>
                {/* Review Header Bar */}
                <Box sx={{ backgroundColor: '#0F2942', color: '#FFFFFF', px: 3, py: 1.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 800, letterSpacing: '0.02em', textTransform: 'uppercase', fontSize: '0.8rem', color: '#90CAF9' }}>
                    Peer Review & Evaluation Portal — View Reviews
                  </Typography>
                  <Chip
                    label={`${reviews.length} Review${reviews.length === 1 ? '' : 's'} Completed`}
                    size="small"
                    sx={{ fontWeight: 700, backgroundColor: 'rgba(255, 255, 255, 0.15)', color: '#FFFFFF' }}
                  />
                </Box>

                <CardContent sx={{ p: 3 }}>
                  {reviewsLoading ? (
                    <TableSkeleton rows={2} columns={3} />
                  ) : reviews.length === 0 ? (
                    <EmptyState
                      icon="bi-hourglass-split"
                      title="Evaluation in Progress"
                      description="Peer reviews are currently in progress by the Program Committee. Once finalized, suggestions will appear here."
                    />
                  ) : (
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3.5 }}>
                      {reviews.map((rev, idx) => (
                        <Paper
                          key={rev.id || idx}
                          elevation={0}
                          sx={{
                            p: 3,
                            border: '1px solid #CBD5E1',
                            borderRadius: 2,
                            backgroundColor: '#FFFFFF',
                          }}
                        >
                          {/* Reviewer Header */}
                          <Box sx={{ borderBottom: '2px solid #E2E8F0', pb: 1.5, mb: 2.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
                            <Typography variant="h6" sx={{ fontWeight: 800, color: '#1565C0' }}>
                              Reviewer #{idx + 1}
                            </Typography>
                            <Chip
                              label={rev.q_reviewer_decision || rev.recommendation || 'Evaluation Completed'}
                              sx={{
                                fontWeight: 800,
                                fontSize: '0.8rem',
                                backgroundColor:
                                  (rev.q_reviewer_decision || rev.recommendation)?.includes('Strongly') || (rev.q_reviewer_decision || rev.recommendation)?.includes('without')
                                    ? '#DCFCE7'
                                    : (rev.q_reviewer_decision || rev.recommendation)?.includes('Reject')
                                    ? '#FEE2E2'
                                    : '#FEF3C7',
                                color:
                                  (rev.q_reviewer_decision || rev.recommendation)?.includes('Strongly') || (rev.q_reviewer_decision || rev.recommendation)?.includes('without')
                                    ? '#166534'
                                    : (rev.q_reviewer_decision || rev.recommendation)?.includes('Reject')
                                    ? '#991B1B'
                                    : '#92400E',
                              }}
                            />
                          </Box>

                          <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#0F2942', mb: 2, textTransform: 'uppercase', fontSize: '0.75rem', letterSpacing: '0.05em' }}>
                            Questions & Evaluation Criteria
                          </Typography>

                          {/* 9 Standard Review Questions List */}
                          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                            {/* Q1 */}
                            <Box sx={{ p: 1.5, backgroundColor: '#F8FAFC', borderRadius: 1.5, border: '1px solid #E2E8F0' }}>
                              <Typography variant="caption" sx={{ fontWeight: 800, color: '#475569', display: 'block', mb: 0.25 }}>
                                1. Relevance to the Scope
                              </Typography>
                              <Typography variant="body2" sx={{ fontWeight: 700, color: '#1565C0' }}>
                                {rev.q_relevance || 'Relevant'}
                              </Typography>
                            </Box>

                            {/* Q2 */}
                            <Box sx={{ p: 1.5, backgroundColor: '#F8FAFC', borderRadius: 1.5, border: '1px solid #E2E8F0' }}>
                              <Typography variant="caption" sx={{ fontWeight: 800, color: '#475569', display: 'block', mb: 0.25 }}>
                                2. Structure of the Paper
                              </Typography>
                              <Typography variant="body2" sx={{ fontWeight: 700, color: '#1565C0' }}>
                                {rev.q_structure || 'Good'}
                              </Typography>
                            </Box>

                            {/* Q3 */}
                            <Box sx={{ p: 1.5, backgroundColor: '#F8FAFC', borderRadius: 1.5, border: '1px solid #E2E8F0' }}>
                              <Typography variant="caption" sx={{ fontWeight: 800, color: '#475569', display: 'block', mb: 0.25 }}>
                                3. Standard of Language
                              </Typography>
                              <Typography variant="body2" sx={{ fontWeight: 700, color: '#1565C0' }}>
                                {rev.q_language || 'Good'}
                              </Typography>
                            </Box>

                            {/* Q4 */}
                            <Box sx={{ p: 1.5, backgroundColor: '#F8FAFC', borderRadius: 1.5, border: '1px solid #E2E8F0' }}>
                              <Typography variant="caption" sx={{ fontWeight: 800, color: '#475569', display: 'block', mb: 0.25 }}>
                                4. Relevance and Clarity of Figures and Tables
                              </Typography>
                              <Typography variant="body2" sx={{ fontWeight: 700, color: '#1565C0' }}>
                                {rev.q_figures_tables || 'Well Defined'}
                              </Typography>
                            </Box>

                            {/* Q5 */}
                            <Box sx={{ p: 1.5, backgroundColor: '#F8FAFC', borderRadius: 1.5, border: '1px solid #E2E8F0' }}>
                              <Typography variant="caption" sx={{ fontWeight: 800, color: '#475569', display: 'block', mb: 0.25 }}>
                                5. Discussion and Conclusions
                              </Typography>
                              <Typography variant="body2" sx={{ fontWeight: 700, color: '#1565C0' }}>
                                {rev.q_discussion_conclusions || 'Good'}
                              </Typography>
                            </Box>

                            {/* Q6 */}
                            <Box sx={{ p: 1.5, backgroundColor: '#F8FAFC', borderRadius: 1.5, border: '1px solid #E2E8F0' }}>
                              <Typography variant="caption" sx={{ fontWeight: 800, color: '#475569', display: 'block', mb: 0.25 }}>
                                6. Adequate References and Correctly Cited
                              </Typography>
                              <Typography variant="body2" sx={{ fontWeight: 700, color: '#1565C0' }}>
                                {rev.q_references_cited || 'Yes'}
                              </Typography>
                            </Box>

                            {/* Q7: Reviewer Comments */}
                            <Box sx={{ p: 2, backgroundColor: '#EFF6FF', borderRadius: 1.5, border: '1px solid #BFDBFE' }}>
                              <Typography variant="caption" sx={{ fontWeight: 800, color: '#1E40AF', display: 'block', mb: 0.5 }}>
                                7. Reviewer's Comments to the Authors
                              </Typography>
                              <Typography variant="body2" sx={{ color: '#1E3A8A', whiteSpace: 'pre-wrap', lineHeight: 1.6, fontWeight: 500 }}>
                                {rev.q_comments_authors || rev.comments_for_authors || 'No comments provided.'}
                              </Typography>
                            </Box>

                            {/* Q8: Editor Notes (Admin only) */}
                            {user?.role === 'admin' && rev.q_special_comments_editor && (
                              <Box sx={{ p: 2, backgroundColor: '#FEF3C7', borderRadius: 1.5, border: '1px solid #FDE68A' }}>
                                <Typography variant="caption" sx={{ fontWeight: 800, color: '#92400E', display: 'block', mb: 0.5 }}>
                                  8. Special Comments to the Editor (Confidential to Chair/Admin)
                                </Typography>
                                <Typography variant="body2" sx={{ color: '#78350F', whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>
                                  {rev.q_special_comments_editor || rev.confidential_chair_notes}
                                </Typography>
                              </Box>
                            )}

                            {/* Q9: Decision */}
                            <Box sx={{ p: 1.5, backgroundColor: '#F8FAFC', borderRadius: 1.5, border: '1px solid #E2E8F0' }}>
                              <Typography variant="caption" sx={{ fontWeight: 800, color: '#475569', display: 'block', mb: 0.25 }}>
                                9. Reviewer's Decision
                              </Typography>
                              <Typography variant="body2" sx={{ fontWeight: 800, color: '#1565C0' }}>
                                {rev.q_reviewer_decision || rev.recommendation || 'Accepted with Minor Revision'}
                              </Typography>
                            </Box>
                          </Box>
                        </Paper>
                      ))}
                    </Box>
                  )}
                </CardContent>
              </Card>
        </Grid>

        {/* Right Column: Files & Authors */}
        <Grid item xs={12} md={4}>
          {/* Files List */}
          <Card sx={{ mb: 3, border: '1px solid #E2E8F0', borderRadius: 2.5 }}>
            <CardContent sx={{ p: 2.5 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 800, mb: 2, color: '#0F2942', display: 'flex', alignItems: 'center', gap: 1 }}>
                <i className="bi bi-folder2-open text-primary"></i> Manuscripts & Artifacts
              </Typography>

              <List disablePadding>
                {submission.files &&
                  submission.files.map((file) => (
                    <Paper
                      key={file.id}
                      elevation={0}
                      sx={{
                        p: 1.5,
                        mb: 1.5,
                        border: '1px solid #E2E8F0',
                        borderRadius: 2,
                        backgroundColor: '#F8FAFC',
                      }}
                    >
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Box sx={{ overflow: 'hidden', mr: 1 }}>
                          <Typography variant="subtitle2" sx={{ fontWeight: 700, fontSize: '0.85rem' }} noWrap>
                            {file.file_name}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {file.file_type?.toUpperCase()} • v{file.version} • {(file.file_size / 1024 / 1024).toFixed(2)} MB
                          </Typography>
                        </Box>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                          <Button
                            variant="outlined"
                            size="small"
                            onClick={() => handleDownload(file)}
                            startIcon={<i className="bi bi-download"></i>}
                            sx={{ textTransform: 'none', fontWeight: 600 }}
                          >
                            PDF
                          </Button>
                          {(user?.role === 'admin' || user?.activeRole === 'chair' || isAuthor) && (
                            <Tooltip title="Delete file from storage">
                              <IconButton
                                size="small"
                                color="error"
                                onClick={() => setDeleteConfirmModal({ open: true, file })}
                                sx={{
                                  border: '1px solid #FECDD3',
                                  borderRadius: 1.5,
                                  p: 0.6,
                                  backgroundColor: '#FFF1F2',
                                  '&:hover': { backgroundColor: '#FFE4E6' },
                                }}
                              >
                                <i className="bi bi-trash3" style={{ fontSize: '0.85rem' }}></i>
                              </IconButton>
                            </Tooltip>
                          )}
                        </Box>
                      </Box>
                    </Paper>
                  ))}
              </List>

              {isAuthor && isRevisionRequired && (
                <Button
                  fullWidth
                  variant="contained"
                  color="warning"
                  onClick={() => setOpenRevisionModal(true)}
                  startIcon={<i className="bi bi-upload"></i>}
                  sx={{ mt: 1, fontWeight: 700 }}
                >
                  Upload Revised Version
                </Button>
              )}
            </CardContent>
          </Card>

          {/* Authors List */}
          <Card sx={{ border: '1px solid #E2E8F0', borderRadius: 2.5, mb: 3 }}>
            <CardContent sx={{ p: 2.5 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 800, mb: 2, color: '#0F2942', display: 'flex', alignItems: 'center', gap: 1 }}>
                <i className="bi bi-people text-primary"></i> Authors List
              </Typography>

              <List disablePadding>
                {submission.authors &&
                  submission.authors.map((author, idx) => (
                    <Paper key={author.id || idx} elevation={0} sx={{ p: 1.5, mb: 1, border: '1px solid #E2E8F0', borderRadius: 2 }}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.25 }}>
                        <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                          {author.name}
                        </Typography>
                        {author.is_primary && <Chip label="Primary" size="small" color="primary" sx={{ height: 20, fontSize: '0.65rem' }} />}
                      </Box>
                      <Typography variant="caption" display="block" color="text.secondary">
                        {author.email}
                      </Typography>
                      <Typography variant="caption" display="block" color="text.secondary">
                        {author.institution} {author.department ? `(${author.department})` : ''}
                      </Typography>
                    </Paper>
                  ))}
              </List>
            </CardContent>
          </Card>

          {/* Assigned Reviewers Panel (Visible to Chair & Admin) */}
          {(user?.role === 'admin' || user?.activeRole === 'chair') && (
            <Card sx={{ border: '1px solid #E2E8F0', borderRadius: 2.5 }}>
              <CardContent sx={{ p: 2.5 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#0F2942', display: 'flex', alignItems: 'center', gap: 1 }}>
                    <i className="bi bi-person-check-fill text-primary"></i> Assigned Reviewers
                  </Typography>
                  <Button
                    size="small"
                    variant="outlined"
                    onClick={() => navigate(`/chair/reviewers?subId=${submission.id}`)}
                    sx={{ textTransform: 'none', fontSize: '0.75rem', fontWeight: 700, borderRadius: 1 }}
                  >
                    Manage
                  </Button>
                </Box>

                {reviews.length === 0 ? (
                  <Box sx={{ p: 2, textAlign: 'center', backgroundColor: '#F8FAFC', borderRadius: 1.5, border: '1px dashed #CBD5E1' }}>
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
                      No reviewers assigned yet
                    </Typography>
                    <Button
                      size="small"
                      variant="contained"
                      onClick={() => navigate(`/chair/reviewers?subId=${submission.id}`)}
                      sx={{ textTransform: 'none', fontSize: '0.75rem', fontWeight: 700, borderRadius: 1 }}
                    >
                      Assign Reviewers Now
                    </Button>
                  </Box>
                ) : (
                  <List disablePadding>
                    {reviews.map((rev, idx) => (
                      <Paper key={rev.id || idx} elevation={0} sx={{ p: 1.5, mb: 1, border: '1.5px solid #BFDBFE', backgroundColor: '#F8FAFC', borderRadius: 1.5 }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.25 }}>
                          <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#1565C0' }}>
                            {rev.reviewer_first_name} {rev.reviewer_last_name}
                          </Typography>
                          <Chip
                            label={rev.q_reviewer_decision ? 'Evaluated' : 'Pending'}
                            size="small"
                            color={rev.q_reviewer_decision ? 'success' : 'default'}
                            sx={{ height: 20, fontSize: '0.65rem', fontWeight: 700 }}
                          />
                        </Box>
                        <Typography variant="caption" display="block" color="text.secondary">
                          {rev.reviewer_email}
                        </Typography>
                        <Typography variant="caption" display="block" color="text.secondary">
                          {rev.reviewer_institution}
                        </Typography>
                        {rev.overall_score && (
                          <Typography variant="caption" sx={{ fontWeight: 700, color: '#166534', mt: 0.5, display: 'block' }}>
                            Score: {rev.overall_score} / 5
                          </Typography>
                        )}
                      </Paper>
                    ))}
                  </List>
                )}
              </CardContent>
            </Card>
          )}
        </Grid>
      </Grid>

      {/* Revision Submission Dialog */}
      <Dialog open={openRevisionModal} onClose={() => setOpenRevisionModal(false)} maxWidth="md" fullWidth>
        <DialogTitle sx={{ fontWeight: 800, borderBottom: '1px solid #E2E8F0', color: '#0F2942' }}>
          Submit Revised Paper & Rebuttal
        </DialogTitle>
        <Box component="form" onSubmit={handleSubmitRevision}>
          <DialogContent sx={{ pt: 3 }}>
            {revisionError && (
              <Alert severity="error" sx={{ mb: 2.5 }}>
                {revisionError}
              </Alert>
            )}

            <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#1565C0', mb: 2 }}>
              1. Edit Paper Metadata (If Modified)
            </Typography>

            <Grid container spacing={2} sx={{ mb: 3 }}>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Paper Title"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  required
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  multiline
                  rows={4}
                  label="Abstract"
                  value={editAbstract}
                  onChange={(e) => setEditAbstract(e.target.value)}
                  required
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Keywords"
                  value={keywordInput}
                  onChange={(e) => setKeywordInput(e.target.value)}
                  onKeyDown={handleAddKeyword}
                  placeholder="Type keyword and press Enter..."
                />
                {editKeywords.length > 0 && (
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 1 }}>
                    {editKeywords.map((kw, i) => (
                      <Chip key={i} label={kw} size="small" onDelete={() => handleRemoveKeyword(kw)} />
                    ))}
                  </Box>
                )}
              </Grid>
            </Grid>

            <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#1565C0', mb: 1 }}>
              2. Upload Revised Manuscript PDF
            </Typography>

            {/* Standardized File Naming Recommendation Box */}
            <Box
              sx={{
                p: 1.5,
                mb: 2,
                borderRadius: 2,
                backgroundColor: '#EFF6FF',
                border: '1px solid #BFDBFE',
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                <i className="bi bi-file-earmark-check" style={{ color: '#1D4ED8', fontSize: '1.1rem' }}></i>
                <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#1E40AF', fontSize: '0.82rem' }}>
                  Recommended File Naming Format
                </Typography>
              </Box>
              <Typography
                variant="body2"
                sx={{
                  fontFamily: 'monospace',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  color: '#1E3A8A',
                  backgroundColor: '#FFFFFF',
                  px: 1.2,
                  py: 0.6,
                  borderRadius: 1,
                  display: 'inline-block',
                  border: '1px dashed #3B82F6',
                }}
              >
                {(submission?.conference_short_name || 'CONF').replace(/\s+/g, '_')}_{submission?.submission_number}_Revision.pdf
              </Typography>
              <Typography variant="caption" sx={{ display: 'block', mt: 0.75, color: '#475569', fontSize: '0.75rem' }}>
                💡 <em>Avoid spaces or special symbols in your filename for seamless tracking across all reviewer systems.</em>
              </Typography>
            </Box>

            <Box
              sx={{
                border: '2px dashed #90CAF9',
                borderRadius: 2.5,
                p: 3,
                textAlign: 'center',
                backgroundColor: '#F8FAFC',
                mb: 3,
              }}
            >
              <input
                type="file"
                accept=".pdf"
                id="revision-pdf-upload"
                style={{ display: 'none' }}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    if (file.size > 10 * 1024 * 1024) {
                      setRevisionError('Selected file exceeds the 10MB limit.');
                      e.target.value = '';
                      setRevisionFile(null);
                      return;
                    }
                    setRevisionError('');
                    setRevisionFile(file);
                  }
                }}
              />
              <label htmlFor="revision-pdf-upload">
                <Button variant="outlined" component="span" startIcon={<i className="bi bi-file-earmark-pdf"></i>}>
                  Select Revised PDF File (Max 10MB)
                </Button>
              </label>
              {revisionFile && (
                <Box sx={{ mt: 1.5 }}>
                  <Typography variant="body2" sx={{ fontWeight: 700, color: '#1565C0' }}>
                    ✓ Selected: {revisionFile.name} ({(revisionFile.size / 1024 / 1024).toFixed(2)} MB)
                  </Typography>
                  {/\s/.test(revisionFile.name) && (
                    <Typography variant="caption" sx={{ color: '#92400E', fontWeight: 600, display: 'block', mt: 0.5 }}>
                      ℹ Note: Spaces in filename will be automatically sanitized to underscores (<code>_</code>) upon upload.
                    </Typography>
                  )}
                </Box>
              )}
            </Box>

            <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#1565C0', mb: 1 }}>
              3. Response to Reviewers & Rebuttal Letter
            </Typography>
            <TextField
              fullWidth
              multiline
              rows={4}
              placeholder="Explain how you addressed reviewer suggestions point-by-point in this revised draft..."
              value={rebuttalNotes}
              onChange={(e) => setRebuttalNotes(e.target.value)}
              helperText="This response will be reviewed by the Program Committee alongside your revised PDF."
            />
          </DialogContent>
          <DialogActions sx={{ p: 2.5, borderTop: '1px solid #E2E8F0' }}>
            <Button
              type="submit"
              variant="contained"
              color="warning"
              disabled={submittingRevision}
              startIcon={submittingRevision ? <CircularProgress size={16} sx={{ color: '#FFFFFF' }} /> : <i className="bi bi-cloud-arrow-up" />}
              sx={{
                fontWeight: 700,
                borderRadius: 1.5,
                '&.Mui-disabled': { backgroundColor: '#D97706', color: '#FFFFFF', opacity: 0.85 },
              }}
            >
              {submittingRevision ? 'Submitting Revision...' : 'Confirm & Submit Revision'}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>

      {/* Revision Submission Success Modal */}
      <Dialog
        open={openRevisionSuccessModal}
        maxWidth="sm"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: 3,
            p: 1,
            boxShadow: '0 20px 40px rgba(0,0,0,0.15)',
          },
        }}
      >
        <DialogTitle sx={{ textAlign: 'center', pt: 3, pb: 1 }}>
          <Box sx={{ display: 'inline-flex', p: 2, borderRadius: '50%', backgroundColor: '#FEF3C7', mb: 2 }}>
            <i className="bi bi-patch-check-fill" style={{ fontSize: '2.5rem', color: '#D97706' }} />
          </Box>
          <Typography variant="h5" sx={{ fontWeight: 800, color: '#123B32' }}>
            Revision Submitted Successfully!
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Your revised manuscript and rebuttal letter have been registered into the peer review portal.
          </Typography>
        </DialogTitle>
        <DialogContent>
          <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 2, backgroundColor: '#FFFBEB', borderColor: '#FDE68A', mb: 2 }}>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              <Typography variant="body2" sx={{ fontWeight: 700, color: '#92400E' }}>
                Paper ID: #{submission?.submission_number}
              </Typography>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                {submission?.title}
              </Typography>
              <Divider sx={{ my: 1 }} />
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <i className="bi bi-envelope-check-fill" style={{ color: '#D97706' }} />
                <Typography variant="caption" color="text.secondary">
                  Notification email dispatched via <strong>Hostinger Email Service</strong> to author and review committee.
                </Typography>
              </Box>
            </Box>
          </Paper>
        </DialogContent>
        <DialogActions sx={{ px: { xs: 2, sm: 3 }, pb: 3, justifyContent: 'center', '& > button': { width: { xs: '100%', sm: 'auto' } } }}>
          <Button
            variant="contained"
            onClick={() => setOpenRevisionSuccessModal(false)}
            sx={{
              borderRadius: 1.5,
              fontWeight: 700,
              textTransform: 'none',
              px: 4,
              backgroundColor: '#D97706',
              color: '#FFFFFF',
              boxShadow: '0 4px 12px rgba(217, 119, 6, 0.3)',
              '&:hover': { backgroundColor: '#B45309' },
            }}
          >
            Acknowledge & Continue
          </Button>
        </DialogActions>
      </Dialog>

      {/* File Deletion Confirmation Modal */}
      <ConfirmModal
        open={deleteConfirmModal.open}
        title="Delete Uploaded File"
        message={`Are you sure you want to permanently delete "${deleteConfirmModal.file?.file_name}" from Cloudflare R2 storage and the system? This action cannot be undone.`}
        confirmText="Yes, Delete Permanently"
        cancelText="Cancel"
        severity="error"
        loading={deletingFile}
        onConfirm={handleDeleteFile}
        onCancel={() => setDeleteConfirmModal({ open: false, file: null })}
      />

      {/* Edit Paper Details & Co-Authors Modal */}
      <Dialog open={editPaperModalOpen} onClose={() => setEditPaperModalOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle sx={{ fontWeight: 800, borderBottom: '1px solid #E2E8F0', color: '#0F2942' }}>
          Edit Paper Details & Authors ({submission?.submission_number})
        </DialogTitle>
        <Box component="form" onSubmit={handleSavePaperEdit}>
          <DialogContent sx={{ pt: 3 }}>
            <Grid container spacing={2.5}>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Manuscript Title"
                  required
                  size="small"
                  value={editPaperTitle}
                  onChange={(e) => setEditPaperTitle(e.target.value)}
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Abstract"
                  required
                  multiline
                  rows={4}
                  size="small"
                  value={editPaperAbstract}
                  onChange={(e) => setEditPaperAbstract(e.target.value)}
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Keywords (comma-separated)"
                  size="small"
                  value={editPaperKeywords}
                  onChange={(e) => setEditPaperKeywords(e.target.value)}
                />
              </Grid>

              {/* Co-Authors Management */}
              <Grid item xs={12}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#0F2942' }}>
                    Authors & Affiliations
                  </Typography>
                  <Button
                    size="small"
                    variant="outlined"
                    startIcon={<i className="bi bi-person-plus"></i>}
                    onClick={handleAddAuthor}
                    sx={{ textTransform: 'none', fontWeight: 700 }}
                  >
                    Add Co-Author
                  </Button>
                </Box>

                {editPaperAuthors.map((author, index) => (
                  <Paper key={index} variant="outlined" sx={{ p: 2, mb: 1.5, borderRadius: 2, backgroundColor: '#F8FAFC' }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                      <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#1565C0' }}>
                        Author #{index + 1} {index === 0 && '(Primary / Corresponding)'}
                      </Typography>
                      {editPaperAuthors.length > 1 && (
                        <IconButton size="small" color="error" onClick={() => handleRemoveAuthor(index)}>
                          <i className="bi bi-trash"></i>
                        </IconButton>
                      )}
                    </Box>
                    <Grid container spacing={1.5}>
                      <Grid item xs={12} sm={4}>
                        <TextField
                          fullWidth
                          size="small"
                          label="Full Name"
                          required
                          value={author.name}
                          onChange={(e) => handleAuthorFieldChange(index, 'name', e.target.value)}
                        />
                      </Grid>
                      <Grid item xs={12} sm={4}>
                        <TextField
                          fullWidth
                          size="small"
                          label="Email Address"
                          required
                          type="email"
                          value={author.email}
                          onChange={(e) => handleAuthorFieldChange(index, 'email', e.target.value)}
                        />
                      </Grid>
                      <Grid item xs={12} sm={4}>
                        <TextField
                          fullWidth
                          size="small"
                          label="Institution"
                          value={author.institution || ''}
                          onChange={(e) => handleAuthorFieldChange(index, 'institution', e.target.value)}
                        />
                      </Grid>
                      <Grid item xs={12} sm={6}>
                        <TextField
                          fullWidth
                          size="small"
                          label="Department"
                          value={author.department || ''}
                          onChange={(e) => handleAuthorFieldChange(index, 'department', e.target.value)}
                        />
                      </Grid>
                      <Grid item xs={12} sm={6}>
                        <TextField
                          fullWidth
                          size="small"
                          label="Country"
                          value={author.country || ''}
                          onChange={(e) => handleAuthorFieldChange(index, 'country', e.target.value)}
                        />
                      </Grid>
                    </Grid>
                  </Paper>
                ))}
              </Grid>
            </Grid>
          </DialogContent>
          <DialogActions sx={{ p: 2.5, borderTop: '1px solid #E2E8F0' }}>
            <Button onClick={() => setEditPaperModalOpen(false)}>Cancel</Button>
            <Button
              type="submit"
              variant="contained"
              disabled={savingPaperEdit || !editPaperTitle.trim()}
              startIcon={savingPaperEdit ? <CircularProgress size={16} sx={{ color: '#FFFFFF' }} /> : <i className="bi bi-check2" />}
              sx={{ fontWeight: 700 }}
            >
              {savingPaperEdit ? 'Saving...' : 'Save Paper & Authors'}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>

      {/* Admin / Chair Status Update Modal */}
      <Dialog open={statusModalOpen} onClose={() => setStatusModalOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 800, borderBottom: '1px solid #E2E8F0', color: '#0F2942' }}>
          Update Paper Status
        </DialogTitle>
        <Box component="form" onSubmit={handleUpdateStatus}>
          <DialogContent sx={{ pt: 3 }}>
            <TextField
              fullWidth
              select
              label="Paper Lifecycle Status"
              required
              size="small"
              value={statusValue}
              onChange={(e) => setStatusValue(e.target.value)}
              sx={{ mb: 2 }}
            >
              <MenuItem value="draft">Draft</MenuItem>
              <MenuItem value="submitted">Submitted</MenuItem>
              <MenuItem value="under_review">Under Review</MenuItem>
              <MenuItem value="revision_required">Revision Required</MenuItem>
              <MenuItem value="accepted">Accepted</MenuItem>
              <MenuItem value="rejected">Rejected</MenuItem>
              <MenuItem value="camera_ready_pending">Camera-Ready Pending</MenuItem>
              <MenuItem value="camera_ready_approved">Camera-Ready Approved</MenuItem>
            </TextField>

            <TextField
              fullWidth
              label="Status Change Notes / Remarks"
              multiline
              rows={3}
              size="small"
              value={statusNotes}
              onChange={(e) => setStatusNotes(e.target.value)}
              placeholder="Optional notes for internal tracking..."
            />
          </DialogContent>
          <DialogActions sx={{ p: 2.5, borderTop: '1px solid #E2E8F0' }}>
            <Button onClick={() => setStatusModalOpen(false)}>Cancel</Button>
            <Button
              type="submit"
              variant="contained"
              disabled={savingStatus}
              startIcon={savingStatus ? <CircularProgress size={16} sx={{ color: '#FFFFFF' }} /> : <i className="bi bi-check2" />}
              sx={{ fontWeight: 700 }}
            >
              {savingStatus ? 'Updating...' : 'Update Status'}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>

      {/* Delete / Withdraw Submission Confirmation */}
      <ConfirmModal
        open={deletePaperModalOpen}
        title={user?.role === 'admin' ? 'Delete Submission Permanently' : 'Withdraw Submission'}
        message={`Are you sure you want to ${user?.role === 'admin' ? 'permanently delete' : 'withdraw'} "${submission?.title}" (${submission?.submission_number})? All uploaded manuscripts and reviews will be permanently removed.`}
        confirmText={user?.role === 'admin' ? 'Delete Submission' : 'Withdraw Submission'}
        confirmColor="error"
        loading={deletingPaper}
        onConfirm={handleDeletePaper}
        onCancel={() => setDeletePaperModalOpen(false)}
        onClose={() => setDeletePaperModalOpen(false)}
      />

      {/* Feedback Toast */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert onClose={() => setSnackbar({ ...snackbar, open: false })} severity={snackbar.severity} sx={{ width: '100%' }}>
          {snackbar.message}
        </Alert>
      </Snackbar>

      <DocumentViewerModal
        open={viewerDoc.open}
        url={viewerDoc.url}
        fileName={viewerDoc.fileName}
        onClose={() => setViewerDoc({ open: false, url: '', fileName: '' })}
      />
    </Box>
  );
}
