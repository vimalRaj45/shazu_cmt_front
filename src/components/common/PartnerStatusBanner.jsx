import React, { useState, useEffect } from 'react';
import { Alert, AlertTitle, Box, Button, Chip, CircularProgress, Stack, Typography } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';

export function usePartnerVerification(journalName) {
  const [checking, setChecking] = useState(Boolean(journalName));
  const [result, setResult] = useState(null);

  useEffect(() => {
    const trimmed = String(journalName || '').trim();
    if (!trimmed) {
      setChecking(false);
      setResult(null);
      return;
    }

    let cancelled = false;
    setChecking(true);

    api
      .get('/conferences/verify-partner', { params: { name: trimmed } })
      .then((res) => {
        if (cancelled) return;
        const data = res.data;
        setResult(data);
        if (data?.active && data?.conference?.id) {
          localStorage.setItem('cmt_selected_conference_id', String(data.conference.id));
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setResult({
          exists: false,
          active: false,
          reason: 'error',
          message: err.response?.data?.error || `Could not verify "${trimmed}". Please try again.`,
        });
      })
      .finally(() => {
        if (!cancelled) setChecking(false);
      });

    return () => {
      cancelled = true;
    };
  }, [journalName]);

  const blocked = Boolean(journalName) && !checking && Boolean(result && !result.active);
  return { checking, result, blocked };
}

export default function PartnerStatusBanner({ journalName, checking, result, fallbackPath = '/login' }) {
  const navigate = useNavigate();

  if (!journalName) return null;

  if (checking) {
    return (
      <Alert severity="info" sx={{ mb: 2.5 }} icon={<CircularProgress size={18} />}>
        Verifying status for <strong>{journalName}</strong> in CMT...
      </Alert>
    );
  }

  if (!result) return null;

  if (!result.active) {
    return (
      <Alert severity="error" sx={{ mb: 2.5 }}>
        <AlertTitle sx={{ fontWeight: 700 }}>
          {result.exists ? 'Journal / Conference Not Active' : 'Journal / Conference Not Found'}
        </AlertTitle>
        <Typography variant="body2" sx={{ mb: 1 }}>
          {result.message}
        </Typography>
        <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
          {result.status && (
            <Chip
              label={`Status: ${String(result.status).replace(/_/g, ' ')}`}
              size="small"
              color="error"
              variant="outlined"
            />
          )}
          <Button size="small" variant="outlined" color="inherit" onClick={() => navigate(fallbackPath, { replace: true })}>
            Go to Standard CMT
          </Button>
        </Stack>
      </Alert>
    );
  }

  const statusLabel = String(result.status || 'open').replace(/_/g, ' ');

  return (
    <Alert severity={result.submissionsOpen ? 'success' : 'info'} sx={{ mb: 2.5 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
        <Typography variant="body2">
          <strong>{result.conference?.name || journalName}</strong> ({result.conference?.short_name || journalName})
        </Typography>
        <Chip
          label={`Status: ${statusLabel}`}
          size="small"
          color={result.submissionsOpen ? 'success' : 'info'}
          sx={{ fontWeight: 700, textTransform: 'capitalize' }}
        />
      </Box>
    </Alert>
  );
}
