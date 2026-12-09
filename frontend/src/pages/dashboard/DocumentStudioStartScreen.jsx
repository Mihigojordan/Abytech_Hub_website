import { useState, useEffect } from 'react';
import { Plus, FileText, Sparkles, ArrowLeft } from 'lucide-react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import documentStudioService from '../../services/documentStudioService';
import { useDashboardTheme } from '../../utils/dashboardTheme';
import { ORG, bb, bc, ba } from '../../utils/homeConstants';
import { TEMPLATE_META } from '../../data/documentStudioCatalog';

const STATUS_CONFIG = {
  DRAFT: { label: 'Draft', color: '#8A949E', bg: 'rgba(138,148,158,.15)' },
  FINAL: { label: 'Final', color: '#1a5c78', bg: 'rgba(26,92,120,.15)' },
  SENT: { label: 'Sent', color: '#22c55e', bg: 'rgba(34,197,94,.15)' },
};

function ThumbMock({ swatch }) {
  const isLight = swatch === '#ffffff';
  return (
    <div style={{
      height: 96, borderRadius: 6, marginBottom: 10, position: 'relative', overflow: 'hidden',
      background: isLight ? '#fdfdfc' : swatch, border: isLight ? '1px solid #e5e5e5' : 'none',
    }}>
      <div style={{ position: 'absolute', top: 10, left: 10, right: 10, height: 10, borderRadius: 2, background: isLight ? 'rgba(14,26,36,.12)' : 'rgba(255,255,255,.25)' }} />
      <div style={{ position: 'absolute', top: 30, left: 10, width: '55%', height: 5, borderRadius: 2, background: isLight ? 'rgba(14,26,36,.08)' : 'rgba(255,255,255,.18)' }} />
      <div style={{ position: 'absolute', top: 42, left: 10, width: '72%', height: 5, borderRadius: 2, background: isLight ? 'rgba(14,26,36,.08)' : 'rgba(255,255,255,.18)' }} />
      <div style={{ position: 'absolute', top: 54, left: 10, width: '40%', height: 5, borderRadius: 2, background: isLight ? 'rgba(14,26,36,.08)' : 'rgba(255,255,255,.18)' }} />
      <div style={{ position: 'absolute', bottom: 8, left: 10, right: 10, height: 14, borderRadius: 2, background: isLight ? 'rgba(232,98,26,.1)' : 'rgba(232,98,26,.35)' }} />
    </div>
  );
}

export default function DocumentStudioStartScreen({ onChoose }) {
  const navigate = useNavigate();
  const { bg, bg2, bg3, textC, text2, border } = useDashboardTheme();
  const [recent, setRecent] = useState([]);
  const [loadingRecent, setLoadingRecent] = useState(true);
  const [hoveredId, setHoveredId] = useState(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const result = await documentStudioService.getDocuments(1, 8);
        if (!cancelled) setRecent(Array.isArray(result.data) ? result.data : []);
      } catch {
        if (!cancelled) setRecent([]);
      } finally {
        if (!cancelled) setLoadingRecent(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const formatDate = (date) => {
    if (!date) return 'N/A';
    const d = new Date(date);
    return isNaN(d.getTime()) ? 'N/A' : d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  return (
    <div className="min-h-screen" style={{ background: bg }}>
      <div style={{ background: bg2, borderBottom: `1px solid ${border}` }}>
        <div className="mx-auto px-4 sm:px-6 py-5 flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center space-x-3">
            <button type="button" onClick={() => navigate('/admin/dashboard/document-studio')}
              style={{ background: bg3, border: `1px solid ${border}`, borderRadius: 4, padding: '7px 12px', color: text2, ...bc(11, 600, {}) }}
              className="flex items-center space-x-2">
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>
            <div className="flex items-center space-x-2">
              <Sparkles className="w-5 h-5" style={{ color: ORG }} />
              <h1 style={bb(26, { color: ORG, lineHeight: 1 })}>Start a New Document</h1>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto px-4 sm:px-6 py-6 space-y-8">
        <div>
          <p style={bc(11, 700, { letterSpacing: 2, textTransform: 'uppercase', color: text2, marginBottom: 14 })}>
            Choose a starting point — you can still change the header style later
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            <motion.div
              whileHover={{ y: -3 }}
              onClick={() => onChoose({ type: 'blank' })}
              style={{ background: bg2, border: `1px solid ${border}`, borderRadius: 6, padding: 12, cursor: 'pointer' }}
            >
              <div style={{
                height: 96, borderRadius: 6, marginBottom: 10, border: `1.5px dashed ${border}`,
                display: 'flex', alignItems: 'center', justifyContent: 'center', background: bg3,
              }}>
                <Plus className="w-7 h-7" style={{ color: text2 }} />
              </div>
              <div style={{ ...ba(12.5, 700, { color: textC }) }}>Blank Document</div>
              <div style={{ ...ba(10.5, 400, { color: text2, marginTop: 2 }) }}>Start from a plain page</div>
            </motion.div>

            {TEMPLATE_META.map((t) => (
              <motion.div
                key={t.id}
                whileHover={{ y: -3 }}
                onMouseEnter={() => setHoveredId(t.id)}
                onMouseLeave={() => setHoveredId((h) => (h === t.id ? null : h))}
                onClick={() => onChoose({ type: 'template', templateId: t.id })}
                style={{
                  background: bg2, border: `1px solid ${hoveredId === t.id ? ORG : border}`, borderRadius: 6, padding: 12, cursor: 'pointer',
                  boxShadow: hoveredId === t.id ? '0 10px 24px rgba(0,0,0,.18)' : 'none', transition: 'border-color .15s, box-shadow .15s',
                }}
              >
                <ThumbMock swatch={t.swatch} />
                <div style={{ ...ba(12.5, 700, { color: textC }) }}>{t.name}</div>
                <div style={{ ...ba(10.5, 400, { color: text2, marginTop: 2 }) }} className="line-clamp-2">{t.desc}</div>
              </motion.div>
            ))}
          </div>
        </div>

        <div>
          <p style={bc(11, 700, { letterSpacing: 2, textTransform: 'uppercase', color: text2, marginBottom: 14 })}>
            Recent Documents
          </p>
          {loadingRecent ? (
            <div style={{ background: bg2, border: `1px solid ${border}`, borderRadius: 6 }} className="p-8 text-center">
              <span style={bc(11, 600, { color: text2 })}>Loading…</span>
            </div>
          ) : recent.length === 0 ? (
            <div style={{ background: bg2, border: `1px solid ${border}`, borderRadius: 6 }} className="p-8 text-center">
              <FileText className="w-8 h-8 mx-auto mb-2" style={{ color: text2, opacity: .5 }} />
              <span style={bc(11, 600, { color: text2 })}>No documents yet — pick a layout above to create your first one.</span>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {recent.map((doc) => (
                <div
                  key={doc.id}
                  onClick={() => navigate(`/admin/dashboard/document-studio/edit/${doc.id}`)}
                  style={{ background: bg2, border: `1px solid ${border}`, borderRadius: 6, padding: 12, cursor: 'pointer' }}
                >
                  <div style={{
                    height: 96, borderRadius: 6, marginBottom: 10, background: bg3,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>
                    <FileText className="w-7 h-7" style={{ color: ORG, opacity: .6 }} />
                  </div>
                  <div style={{ ...ba(12.5, 700, { color: textC }) }} className="truncate">{doc.name}</div>
                  <div className="flex items-center justify-between" style={{ marginTop: 4 }}>
                    <span style={{
                      padding: '1px 7px', borderRadius: 3, fontSize: 9, fontWeight: 700, letterSpacing: .5,
                      textTransform: 'uppercase', ...( { backgroundColor: (STATUS_CONFIG[doc.status] || STATUS_CONFIG.DRAFT).bg, color: (STATUS_CONFIG[doc.status] || STATUS_CONFIG.DRAFT).color } ),
                    }}>
                      {(STATUS_CONFIG[doc.status] || STATUS_CONFIG.DRAFT).label}
                    </span>
                    <span style={{ ...ba(10, 400, { color: text2 }) }}>{formatDate(doc.updatedAt)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
