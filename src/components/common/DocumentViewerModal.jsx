import React, { useMemo, useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  Stack,
  IconButton,
  Alert,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import DownloadIcon from '@mui/icons-material/Download';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';

const IMAGE_EXTS = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg']);
const OFFICE_EXTS = new Set(['.doc', '.docx', '.ppt', '.pptx', '.xls', '.xlsx']);
const INLINE_DOC_EXTS = new Set(['.pdf', '.txt', '.md', '.csv', '.tex', '.json']);

function getExtension(fileName = '', url = '') {
  const cleanName = String(fileName || '').split('?')[0];
  const fromName = cleanName.includes('.') ? `.${cleanName.split('.').pop().toLowerCase()}` : '';
  if (fromName) return fromName;

  const cleanUrl = String(url || '').split('?')[0];
  return cleanUrl.includes('.') ? `.${cleanUrl.split('.').pop().toLowerCase()}` : '';
}

export default function DocumentViewerModal({ open, onClose, url, fileName = 'Document' }) {
  const [officeEngine, setOfficeEngine] = useState('office'); // 'office' | 'google'

  const ext = useMemo(() => getExtension(fileName, url), [fileName, url]);
  const isImage = IMAGE_EXTS.has(ext);
  const isOffice = OFFICE_EXTS.has(ext);
  const isInlineDoc = INLINE_DOC_EXTS.has(ext) || !ext;

  const embedUrl = useMemo(() => {
    if (!url) return '';
    if (isOffice) {
      return officeEngine === 'google'
        ? `https://docs.google.com/gview?url=${encodeURIComponent(url)}&embedded=true`
        : `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(url)}`;
    }
    return url;
  }, [url, isOffice, officeEngine]);

  return (
    <Dialog open={Boolean(open && url)} onClose={onClose} maxWidth="lg" fullWidth>
      <DialogTitle
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 2,
          py: 1.5,
          px: 2.5,
          backgroundColor: '#123B32',
          color: '#FFFFFF',
        }}
      >
        <Typography variant="subtitle1" sx={{ fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {fileName || 'Document Preview'}
        </Typography>
        <Stack direction="row" spacing={1} alignItems="center">
          {isOffice && (
            <Button
              size="small"
              variant="outlined"
              onClick={() => setOfficeEngine((prev) => (prev === 'office' ? 'google' : 'office'))}
              sx={{ color: '#FFFFFF', borderColor: 'rgba(255,255,255,0.4)' }}
            >
              {officeEngine === 'office' ? 'Switch to Google Viewer' : 'Switch to Office Viewer'}
            </Button>
          )}
          <Button
            size="small"
            variant="outlined"
            startIcon={<OpenInNewIcon />}
            href={url || '#'}
            target="_blank"
            rel="noopener noreferrer"
            sx={{ color: '#FFFFFF', borderColor: 'rgba(255,255,255,0.4)' }}
          >
            New Tab
          </Button>
          <Button
            size="small"
            variant="contained"
            startIcon={<DownloadIcon />}
            href={url || '#'}
            download={fileName || true}
            target="_blank"
            rel="noopener noreferrer"
            sx={{ backgroundColor: '#FFFFFF', color: '#123B32', '&:hover': { backgroundColor: '#F1F5F9' } }}
          >
            Download
          </Button>
          <IconButton size="small" onClick={onClose} sx={{ color: '#FFFFFF' }}>
            <CloseIcon />
          </IconButton>
        </Stack>
      </DialogTitle>

      <DialogContent sx={{ p: 0, backgroundColor: '#F8FAFC', minHeight: '72vh', display: 'flex', flexDirection: 'column' }}>
        {!url ? null : isImage ? (
          <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', p: 2 }}>
            <Box
              component="img"
              src={url}
              alt={fileName}
              sx={{ maxWidth: '100%', maxHeight: '72vh', objectFit: 'contain', borderRadius: 1, boxShadow: 2 }}
            />
          </Box>
        ) : isInlineDoc || isOffice ? (
          <Box
            component="iframe"
            src={embedUrl}
            title={fileName}
            sx={{ width: '100%', height: '75vh', border: 'none', flex: 1 }}
          />
        ) : (
          <Box sx={{ p: 4, textAlign: 'center', m: 'auto' }}>
            <Alert severity="info" sx={{ mb: 2 }}>
              In-browser preview is not supported for <strong>{ext}</strong> files. You can download it below.
            </Alert>
            <Button
              variant="contained"
              startIcon={<DownloadIcon />}
              href={url}
              download={fileName || true}
              target="_blank"
              rel="noopener noreferrer"
              sx={{ backgroundColor: '#123B32', '&:hover': { backgroundColor: '#0E2E27' } }}
            >
              Download {fileName}
            </Button>
          </Box>
        )}
      </DialogContent>

      <DialogActions sx={{ px: 2.5, py: 1.5 }}>
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  );
}
