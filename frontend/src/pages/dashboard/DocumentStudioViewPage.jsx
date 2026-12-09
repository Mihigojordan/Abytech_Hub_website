import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Edit, Download, Send, Loader2, AlertCircle } from 'lucide-react';
import { motion } from 'framer-motion';
import documentStudioService from '../../services/documentStudioService';
import { useDashboardTheme } from '../../utils/dashboardTheme';
import { ORG, bb, bc, ba } from '../../utils/homeConstants';

export default function DocumentStudioViewPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { bg, bg2, bg3, textC, text2, border } = useDashboardTheme();

  const [doc, setDoc] = useState(null);
  const [pdfUrl, setPdfUrl] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showEmail, setShowEmail] = useState(false);
  const [emailTo, setEmailTo] = useState('');
  const [emailSubject, setEmailSubject] = useState('');
  const [emailMessage, setEmailMessage] = useState('Please find the attached document.');
  const [sending, setSending] = useState(false);
  const [toast, setToast] = useState(null);
  const objectUrlRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        const d = await documentStudioService.getDocument(id);
        if (cancelled) return;
        setDoc(d);
        setEmailSubject(`${d.name} from Abytech Hub`);
        const blob = await documentStudioService.renderPreviewPdf(d.name, d.data);
        if (cancelled) return;
        const url = URL.createObjectURL(blob);
        objectUrlRef.current = url;
        setPdfUrl(url);
      } catch (err) {
        if (!cancelled) setError(err.message || 'Failed to load document');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    };
  }, [id]);

  const showToast = (type, message) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3000);
  };

  const handleDownload = () => {
    if (!pdfUrl || !doc) return;
    const a = document.createElement('a');
    a.href = pdfUrl;
    a.download = `${doc.name.replace(/[^a-z0-9]+/gi, '-')}.pdf`;
    a.click();
  };

  const handleSendEmail = async () => {
    if (!emailTo.trim()) { showToast('error', 'Enter a recipient email'); return; }
    try {
      setSending(true);
      await documentStudioService.sendEmail(id, { to: emailTo.trim(), subject: emailSubject.trim(), message: emailMessage.trim() });
      setShowEmail(false);
      showToast('success', `Sent to ${emailTo.trim()} ✓`);
    } catch (err) {
      showToast('error', err.message || 'Failed to send email');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-screen" style={{ background: bg }}>
      <div style={{ background: bg2, borderBottom: `1px solid ${border}` }}>
        <div className="mx-auto px-4 sm:px-6 py-4 flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center space-x-3">
            <button onClick={() => navigate('/admin/dashboard/document-studio')}
              style={{ background: bg3, border: `1px solid ${border}`, borderRadius: 4, padding: '7px 12px', color: text2, ...bc(11, 600, {}) }}
              className="flex items-center space-x-2">
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>
            <h1 style={bb(22, { color: ORG, lineHeight: 1 })}>{doc?.name || 'Loading…'}</h1>
          </div>
          <div className="flex items-center space-x-2">
            <button onClick={() => setShowEmail(true)} disabled={!doc}
              style={{ background: bg3, border: `1px solid ${border}`, borderRadius: 4, padding: '7px 12px', color: text2, ...bc(11, 600, {}), opacity: doc ? 1 : 0.5 }}
              className="flex items-center space-x-2">
              <Send className="w-3.5 h-3.5" />
              <span>Send Email</span>
            </button>
            <button onClick={handleDownload} disabled={!pdfUrl}
              style={{ background: bg3, border: `1px solid ${border}`, borderRadius: 4, padding: '7px 12px', color: text2, ...bc(11, 600, {}), opacity: pdfUrl ? 1 : 0.5 }}
              className="flex items-center space-x-2">
              <Download className="w-3.5 h-3.5" />
              <span>Download</span>
            </button>
            <button onClick={() => navigate(`/admin/dashboard/document-studio/edit/${id}`)}
              style={{ background: ORG, color: '#fff', borderRadius: 4, padding: '7px 14px', ...bc(11, 700, {}) }}
              className="flex items-center space-x-2">
              <Edit className="w-3.5 h-3.5" />
              <span>Edit</span>
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto px-4 sm:px-6 py-6">
        {loading ? (
          <div style={{ background: bg2, border: `1px solid ${border}`, borderRadius: 4 }} className="p-16 text-center">
            <Loader2 className="w-8 h-8 mx-auto mb-3 animate-spin" style={{ color: ORG }} />
            <span style={bc(12, 600, { color: text2 })}>Rendering document…</span>
          </div>
        ) : error ? (
          <div style={{ background: 'rgba(232,64,64,.1)', border: '1px solid rgba(232,64,64,.3)', borderRadius: 4, padding: '16px 20px', color: '#e84040' }}
            className="flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span style={ba(12, 600, {})}>{error}</span>
          </div>
        ) : (
          <div style={{ background: '#525659', border: `1px solid ${border}`, borderRadius: 4, overflow: 'hidden' }}>
            <iframe title="Document preview" src={pdfUrl} style={{ width: '100%', height: '85vh', border: 'none', display: 'block' }} />
          </div>
        )}
      </div>

      {showEmail && (
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4" style={{ background: 'rgba(0,0,0,.75)' }}>
          <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
            style={{ background: bg2, border: `1px solid ${border}`, borderRadius: 4 }} className="w-full max-w-md p-6">
            <h3 style={bb(22, { color: textC, lineHeight: 1 })} className="mb-4">Send By Email</h3>
            <div className="space-y-3 mb-5">
              <div>
                <label style={bc(10, 700, { letterSpacing: 1, textTransform: 'uppercase', color: text2 })} className="block mb-1">Recipient</label>
                <input type="email" value={emailTo} onChange={(e) => setEmailTo(e.target.value)} placeholder="client@example.com"
                  style={{ width: '100%', padding: '9px 12px', background: bg3, border: `1px solid ${border}`, borderRadius: 4, color: textC, outline: 'none', ...ba(12) }} />
              </div>
              <div>
                <label style={bc(10, 700, { letterSpacing: 1, textTransform: 'uppercase', color: text2 })} className="block mb-1">Subject</label>
                <input type="text" value={emailSubject} onChange={(e) => setEmailSubject(e.target.value)}
                  style={{ width: '100%', padding: '9px 12px', background: bg3, border: `1px solid ${border}`, borderRadius: 4, color: textC, outline: 'none', ...ba(12) }} />
              </div>
              <div>
                <label style={bc(10, 700, { letterSpacing: 1, textTransform: 'uppercase', color: text2 })} className="block mb-1">Message</label>
                <textarea value={emailMessage} onChange={(e) => setEmailMessage(e.target.value)} rows={3}
                  style={{ width: '100%', padding: '9px 12px', background: bg3, border: `1px solid ${border}`, borderRadius: 4, color: textC, outline: 'none', resize: 'vertical', ...ba(12) }} />
              </div>
            </div>
            <div className="flex items-center justify-end space-x-3">
              <button onClick={() => setShowEmail(false)} style={{ background: bg3, border: `1px solid ${border}`, borderRadius: 4, padding: '8px 20px', color: textC, ...bc(12, 600, {}) }}>Cancel</button>
              <button onClick={handleSendEmail} disabled={sending}
                style={{ background: ORG, color: '#fff', borderRadius: 4, padding: '8px 20px', ...bc(12, 700, {}), opacity: sending ? 0.7 : 1 }}>
                {sending ? 'Sending…' : 'Send'}
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {toast && (
        <motion.div initial={{ opacity: 0, y: -50 }} animate={{ opacity: 1, y: 0 }} className="fixed top-4 right-4 z-50">
          <div style={toast.type === 'success'
            ? { background: 'rgba(34,197,94,.15)', border: '2px solid rgba(34,197,94,.4)', color: '#22c55e', borderRadius: 4, padding: '10px 16px' }
            : { background: 'rgba(232,64,64,.15)', border: '2px solid rgba(232,64,64,.4)', color: '#e84040', borderRadius: 4, padding: '10px 16px' }}>
            <span style={bc(12, 700, {})}>{toast.message}</span>
          </div>
        </motion.div>
      )}
    </div>
  );
}
