import { useState, useEffect } from 'react';
import {
  Plus, Edit, Trash2, Search, Eye, ChevronLeft, ChevronRight,
  AlertTriangle, CheckCircle, XCircle, X, AlertCircle, RefreshCw,
  FileText, Sparkles, Clock, Send, FileCheck,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import documentStudioService from '../../services/documentStudioService';
import { useDashboardTheme } from '../../utils/dashboardTheme';
import { ORG, bb, bc, ba } from '../../utils/homeConstants';

const STATUS_CONFIG = {
  DRAFT: { label: 'Draft', color: '#8A949E', bg: 'rgba(138,148,158,.15)' },
  FINAL: { label: 'Final', color: '#1a5c78', bg: 'rgba(26,92,120,.15)' },
  SENT: { label: 'Sent', color: '#22c55e', bg: 'rgba(34,197,94,.15)' },
};

const DocumentStudioManagement = () => {
  const [allDocuments, setAllDocuments] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [operationStatus, setOperationStatus] = useState(null);
  const [operationLoading, setOperationLoading] = useState(false);
  const navigate = useNavigate();
  const { bg, bg2, bg3, textC, text2, text3, border } = useDashboardTheme();

  useEffect(() => { loadData(); }, []);
  useEffect(() => {
    const filtered = searchTerm.trim()
      ? allDocuments.filter((d) => d.name?.toLowerCase().includes(searchTerm.toLowerCase()))
      : allDocuments;
    setDocuments(filtered);
    setCurrentPage(1);
  }, [searchTerm, allDocuments]);

  const loadData = async () => {
    try {
      setLoading(true);
      const result = await documentStudioService.getDocuments(1, 1000);
      setAllDocuments(Array.isArray(result.data) ? result.data : []);
      setError(null);
    } catch (err) {
      setError(err.message || 'Failed to load documents');
      setAllDocuments([]);
    } finally {
      setLoading(false);
    }
  };

  const showOperationStatus = (type, message, duration = 3000) => {
    setOperationStatus({ type, message });
    setTimeout(() => setOperationStatus(null), duration);
  };

  const handleCreate = () => navigate('/admin/dashboard/document-studio/create');
  const handleEdit = (doc) => navigate(`/admin/dashboard/document-studio/edit/${doc.id}`);
  const handleView = (doc) => navigate(`/admin/dashboard/document-studio/view/${doc.id}`);

  const handleDelete = async (doc) => {
    try {
      setOperationLoading(true);
      await documentStudioService.deleteDocument(doc.id);
      setDeleteConfirm(null);
      await loadData();
      showOperationStatus('success', `"${doc.name}" deleted successfully!`);
    } catch (err) {
      showOperationStatus('error', err.message || 'Failed to delete document');
    } finally {
      setOperationLoading(false);
    }
  };

  const formatDate = (date) => {
    if (!date) return 'N/A';
    const parsed = new Date(date);
    return isNaN(parsed.getTime()) ? 'N/A' : parsed.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  const getStatusBadge = (status) => {
    const config = STATUS_CONFIG[status] || STATUS_CONFIG.DRAFT;
    return (
      <span style={{
        padding: '2px 10px', borderRadius: 4, fontSize: 10, fontWeight: 700, letterSpacing: 1,
        textTransform: 'uppercase', backgroundColor: config.bg, color: config.color,
        fontFamily: "'Barlow Condensed',sans-serif",
      }}>
        {config.label}
      </span>
    );
  };

  const stats = {
    total: allDocuments.length,
    draft: allDocuments.filter((d) => d.status === 'DRAFT').length,
    final: allDocuments.filter((d) => d.status === 'FINAL').length,
    sent: allDocuments.filter((d) => d.status === 'SENT').length,
  };
  const statCards = [
    { label: 'Total Documents', value: stats.total, icon: FileText },
    { label: 'Draft', value: stats.draft, icon: Clock },
    { label: 'Final', value: stats.final, icon: FileCheck },
    { label: 'Sent', value: stats.sent, icon: Send },
  ];

  const totalPages = Math.ceil(documents.length / itemsPerPage) || 1;
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentDocuments = documents.slice(startIndex, endIndex);

  return (
    <div className="min-h-screen" style={{ background: bg }}>
      <div style={{ background: bg2, borderBottom: `1px solid ${border}` }} className="relative overflow-hidden">
        <div className="mx-auto px-1 sm:px-6 py-6 relative">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div>
              <div className="flex items-center space-x-3 mb-2">
                <div style={{ width: 4, height: 28, background: ORG, borderRadius: 2, flexShrink: 0 }} />
                <motion.div animate={{ rotate: [0, 10, -10, 0] }} transition={{ duration: 2, repeat: Infinity, repeatDelay: 5 }}>
                  <Sparkles className="w-5 h-5" style={{ color: ORG }} />
                </motion.div>
                <h1 style={bb(28, { color: ORG, lineHeight: 1 })}>Document Studio</h1>
              </div>
              <p style={bc(11, 400, { color: text2, marginLeft: 7 })}>Create, edit and send branded documents</p>
            </div>
            <div className="flex items-center space-x-2">
              <motion.button whileHover={{ scale: 1.05, y: -2, rotate: 180 }} whileTap={{ scale: 0.95 }} onClick={loadData} disabled={loading}
                style={{ ...bc(11, 600, { color: text2, background: bg3, border: `1px solid ${border}`, borderRadius: 4, padding: '7px 12px', opacity: loading ? 0.5 : 1 }) }}
                className="flex items-center space-x-2">
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">Refresh</span>
              </motion.button>
              <motion.button whileHover={{ scale: 1.05, y: -2 }} whileTap={{ scale: 0.95 }} onClick={handleCreate}
                style={{ background: ORG, color: '#fff', borderRadius: 4, padding: '7px 14px', ...bc(11, 700, {}) }}
                className="flex items-center space-x-2">
                <Plus className="w-3.5 h-3.5" />
                <span>New Document</span>
              </motion.button>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto px-4 sm:px-6 py-6 space-y-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {statCards.map((stat, index) => (
            <motion.div key={index} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.1 }}
              whileHover={{ y: -4, scale: 1.02 }} style={{ background: bg2, border: `1px solid ${border}`, borderRadius: 4 }}
              className="relative p-4 overflow-hidden">
              <div className="relative flex items-center space-x-3">
                <div style={{ padding: 10, borderRadius: 4, background: 'rgba(232,98,26,.1)', border: '1px solid rgba(232,98,26,.2)' }}>
                  <stat.icon className="w-4 h-4" style={{ color: ORG }} />
                </div>
                <div className="flex-1">
                  <p style={bc(10, 700, { letterSpacing: 3, textTransform: 'uppercase', color: text2 })} className="mb-0.5">{stat.label}</p>
                  <p style={bb(32, { color: ORG, lineHeight: 1 })}>{stat.value}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          style={{ background: bg2, border: `1px solid ${border}`, borderRadius: 4 }} className="p-4">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2" style={{ color: text2 }} />
            <input
              type="text"
              placeholder="Search documents by name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{
                width: '100%', paddingLeft: 36, paddingRight: searchTerm ? 36 : 14, paddingTop: 9, paddingBottom: 9,
                background: bg3, border: `1px solid ${border}`, borderRadius: 4, color: textC, outline: 'none', ...ba(12, 400, {}),
              }}
            />
            {searchTerm && (
              <button onClick={() => setSearchTerm('')} className="absolute right-3 top-1/2 transform -translate-y-1/2" style={{ color: text2 }}>
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </motion.div>

        <AnimatePresence>
          {error && (
            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
              style={{ background: 'rgba(232,64,64,.1)', border: '1px solid rgba(232,64,64,.3)', borderRadius: 4, padding: '12px 16px', color: '#e84040' }}
              className="flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span style={ba(12, 600, {})}>{error}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {loading ? (
          <div style={{ background: bg2, border: `1px solid ${border}`, borderRadius: 4 }} className="p-12 text-center">
            <div className="inline-flex flex-col items-center space-y-3">
              <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                style={{ width: 32, height: 32, borderRadius: '50%', border: `3px solid ${border}`, borderTopColor: ORG }} />
              <span style={bc(11, 600, { color: text2 })}>Loading documents...</span>
            </div>
          </div>
        ) : documents.length === 0 ? (
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
            style={{ background: bg2, border: `1px solid ${border}`, borderRadius: 4 }} className="w-full p-12 text-center">
            <FileText className="w-16 h-16 mx-auto mb-4" style={{ color: text3 }} />
            <p style={bb(28, { color: textC, lineHeight: 1 })} className="mb-2">
              {searchTerm ? 'No Documents Found' : 'No Documents Yet'}
            </p>
            <p style={bc(12, 400, { color: text2 })} className="mb-4">
              {searchTerm ? 'Try a different search term.' : 'Create your first branded document to get started.'}
            </p>
            {!searchTerm && (
              <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={handleCreate}
                style={{ background: ORG, color: '#fff', borderRadius: 4, padding: '8px 18px', ...bc(12, 700, {}) }}
                className="inline-flex items-center space-x-2">
                <Plus className="w-4 h-4" />
                <span>Create First Document</span>
              </motion.button>
            )}
          </motion.div>
        ) : (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <div style={{ background: bg2, border: `1px solid ${border}`, borderRadius: 4 }} className="w-full">
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead style={{ background: bg3 }}>
                    <tr>
                      <th className="text-left py-3 px-4" style={bc(10, 700, { letterSpacing: 3, textTransform: 'uppercase', color: text2 })}>Name</th>
                      <th className="text-left py-3 px-4 hidden md:table-cell" style={bc(10, 700, { letterSpacing: 3, textTransform: 'uppercase', color: text2 })}>Template</th>
                      <th className="text-left py-3 px-4" style={bc(10, 700, { letterSpacing: 3, textTransform: 'uppercase', color: text2 })}>Status</th>
                      <th className="text-left py-3 px-4 hidden md:table-cell" style={bc(10, 700, { letterSpacing: 3, textTransform: 'uppercase', color: text2 })}>Owner</th>
                      <th className="text-left py-3 px-4 hidden lg:table-cell" style={bc(10, 700, { letterSpacing: 3, textTransform: 'uppercase', color: text2 })}>Updated</th>
                      <th className="text-right py-3 px-4" style={bc(10, 700, { letterSpacing: 3, textTransform: 'uppercase', color: text2 })}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {currentDocuments.map((doc, index) => (
                      <motion.tr key={doc.id} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: index * 0.04 }}
                        style={{ background: bg2, borderBottom: `1px solid ${border}` }}
                        onMouseEnter={(e) => e.currentTarget.style.background = bg3}
                        onMouseLeave={(e) => e.currentTarget.style.background = bg2}>
                        <td className="py-3 px-4">
                          <button onClick={() => handleView(doc)} className="flex items-center space-x-2 text-left" style={{ ...ba(12, 600, { color: textC }), cursor: 'pointer' }}>
                            <FileText className="w-4 h-4" style={{ color: ORG, flexShrink: 0 }} />
                            <span>{doc.name || 'Untitled Document'}</span>
                          </button>
                        </td>
                        <td className="py-3 px-4 hidden md:table-cell" style={{ color: text2, ...ba(12) }}>{doc.template?.name || '—'}</td>
                        <td className="py-3 px-4">{getStatusBadge(doc.status)}</td>
                        <td className="py-3 px-4 hidden md:table-cell" style={{ color: text2, ...ba(12) }}>{doc.createdByAdmin?.adminName || 'Unknown'}</td>
                        <td className="py-3 px-4 hidden lg:table-cell" style={{ color: text2, ...ba(12) }}>{formatDate(doc.updatedAt)}</td>
                        <td className="py-3 px-4">
                          <div className="flex items-center justify-end space-x-1">
                            <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.95 }} onClick={() => handleView(doc)}
                              style={{ background: bg3, border: `1px solid ${border}`, borderRadius: 4, padding: '5px 7px', color: text2 }} title="View">
                              <Eye className="w-3.5 h-3.5" />
                            </motion.button>
                            <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.95 }} onClick={() => handleEdit(doc)}
                              style={{ background: bg3, border: `1px solid ${border}`, borderRadius: 4, padding: '5px 7px', color: text2 }} title="Edit">
                              <Edit className="w-3.5 h-3.5" />
                            </motion.button>
                            <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.95 }} onClick={() => setDeleteConfirm(doc)}
                              style={{ background: bg3, border: `1px solid ${border}`, borderRadius: 4, padding: '5px 7px', color: '#e84040' }} title="Delete">
                              <Trash2 className="w-3.5 h-3.5" />
                            </motion.button>
                          </div>
                        </td>
                      </motion.tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {documents.length > 0 && (
              <div className="flex items-center justify-between px-2 py-3 mt-4" style={{ background: bg2, border: `1px solid ${border}`, borderRadius: 4 }}>
                <div style={{ ...ba(11, 400, { color: text2 }) }}>
                  Showing <span style={{ fontWeight: 600, color: textC }}>{startIndex + 1}</span>–<span style={{ fontWeight: 600, color: textC }}>{Math.min(endIndex, documents.length)}</span> of <span style={{ fontWeight: 600, color: textC }}>{documents.length}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={() => setCurrentPage((p) => Math.max(1, p - 1))} disabled={currentPage === 1}
                    style={{ background: bg3, border: `1px solid ${border}`, borderRadius: 4, padding: '5px 8px', color: text2, opacity: currentPage === 1 ? 0.4 : 1 }}>
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </motion.button>
                  <span style={bc(11, 600, { color: textC })}>{currentPage} / {totalPages}</span>
                  <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages}
                    style={{ background: bg3, border: `1px solid ${border}`, borderRadius: 4, padding: '5px 8px', color: text2, opacity: currentPage === totalPages ? 0.4 : 1 }}>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </motion.button>
                </div>
              </div>
            )}
          </motion.div>
        )}

        <AnimatePresence>
          {operationStatus && (
            <motion.div initial={{ opacity: 0, y: -50, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -50, scale: 0.9 }}
              className="fixed top-4 right-4 z-50">
              <div style={operationStatus.type === 'success'
                ? { background: 'rgba(34,197,94,.15)', border: '2px solid rgba(34,197,94,.4)', color: '#22c55e', borderRadius: 4, padding: '10px 16px' }
                : { background: 'rgba(232,64,64,.15)', border: '2px solid rgba(232,64,64,.4)', color: '#e84040', borderRadius: 4, padding: '10px 16px' }}
                className="flex items-center space-x-3">
                {operationStatus.type === 'success' ? <CheckCircle className="w-5 h-5 flex-shrink-0" /> : <XCircle className="w-5 h-5 flex-shrink-0" />}
                <span style={bc(12, 700, {})}>{operationStatus.message}</span>
                <button onClick={() => setOperationStatus(null)} className="ml-2"><X className="w-4 h-4" /></button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {operationLoading && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 flex items-center justify-center z-40" style={{ background: 'rgba(0,0,0,.75)' }}>
              <div style={{ background: bg2, border: `1px solid ${border}`, borderRadius: 4, padding: 32 }} className="flex flex-col items-center space-y-4">
                <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                  style={{ width: 48, height: 48, borderRadius: '50%', border: `4px solid ${border}`, borderTopColor: ORG }} />
                <span style={bc(13, 700, { color: textC })}>Processing...</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {deleteConfirm && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 flex items-center justify-center z-50 p-4" style={{ background: 'rgba(0,0,0,.75)' }}>
              <motion.div initial={{ scale: 0.9, opacity: 0, y: 20 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.9, opacity: 0, y: 20 }}
                style={{ background: bg2, border: `1px solid ${border}`, borderRadius: 4 }} className="w-full max-w-md p-6">
                <div className="flex items-start space-x-4 mb-5">
                  <div style={{ width: 48, height: 48, borderRadius: 4, background: 'rgba(232,64,64,.15)', border: '1px solid rgba(232,64,64,.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <AlertTriangle className="w-6 h-6" style={{ color: '#e84040' }} />
                  </div>
                  <div className="flex-1">
                    <h3 style={bb(22, { color: textC, lineHeight: 1 })} className="mb-1">Delete Document?</h3>
                    <p style={bc(11, 400, { color: text2 })}>This action cannot be undone</p>
                  </div>
                </div>
                <div style={{ background: bg3, borderRadius: 4, padding: '12px 16px', marginBottom: 24 }}>
                  <p style={ba(12, 400, { color: text2 })}>Are you sure you want to delete <span style={{ fontWeight: 700, color: textC }}>"{deleteConfirm.name}"</span>?</p>
                </div>
                <div className="flex items-center justify-end space-x-3">
                  <button onClick={() => setDeleteConfirm(null)} style={{ background: bg3, border: `1px solid ${border}`, borderRadius: 4, padding: '8px 20px', color: textC, ...bc(12, 600, {}) }}>Cancel</button>
                  <button onClick={() => handleDelete(deleteConfirm)} style={{ background: '#e84040', color: '#fff', borderRadius: 4, padding: '8px 20px', ...bc(12, 700, {}) }}>Delete Document</button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default DocumentStudioManagement;
