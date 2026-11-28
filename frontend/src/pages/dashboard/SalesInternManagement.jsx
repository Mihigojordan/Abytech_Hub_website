import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus, Search, Eye, Trash2, RefreshCw, TrendingUp, CheckCircle, XCircle,
  AlertCircle, Clock, Users, X,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import salesInternService from '../../services/salesInternService';
import { useDashboardTheme } from '../../utils/dashboardTheme';
import { ORG, TEAL, bb, bc, ba } from '../../utils/homeConstants';

const RESULT_META = {
  PASSED: { label: 'Passed', color: '#4ade80', bg: 'rgba(74,222,128,.15)' },
  NOT_PASSED: { label: 'Not Passed', color: '#e84040', bg: 'rgba(232,64,64,.15)' },
  PENDING: { label: 'Pending', color: '#fbbf24', bg: 'rgba(251,191,36,.15)' },
};

const toDateInput = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '');

const EMPTY_FORM = {
  internName: '', supervisorName: '', periodStart: '', periodEnd: '',
  targetQualifiedLeads: 20, targetSignedContracts: 2, targetBusinessContacts: 50, targetProductDemos: 10,
};

export default function SalesInternManagement() {
  const navigate = useNavigate();
  const { bg, bg2, bg3, textC, text2, text3, border } = useDashboardTheme();

  const [evaluations, setEvaluations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [operationStatus, setOperationStatus] = useState(null);

  const showOperationStatus = (type, message, duration = 3000) => {
    setOperationStatus({ type, message });
    window.setTimeout(() => setOperationStatus(null), duration);
  };

  const loadData = async () => {
    try {
      setLoading(true);
      const rows = await salesInternService.getEvaluations();
      setEvaluations(Array.isArray(rows) ? rows : []);
      setError(null);
    } catch (err) {
      setError(err.message || 'Failed to load evaluations');
      setEvaluations([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const filtered = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return evaluations;
    return evaluations.filter((e) =>
      e.internName?.toLowerCase().includes(term) || e.supervisorName?.toLowerCase().includes(term));
  }, [evaluations, searchTerm]);

  const stats = useMemo(() => ({
    total: evaluations.length,
    passed: evaluations.filter((e) => e.dashboard?.finalResult === 'PASSED').length,
    notPassed: evaluations.filter((e) => e.dashboard?.finalResult === 'NOT_PASSED').length,
    pending: evaluations.filter((e) => e.dashboard?.finalResult === 'PENDING').length,
  }), [evaluations]);

  const openAddModal = () => {
    setFormData(EMPTY_FORM);
    setFormError('');
    setShowAddModal(true);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!formData.internName.trim()) return setFormError('Business name is required');
    if (!formData.periodStart || !formData.periodEnd) return setFormError('Period start and end dates are required');
    if (new Date(formData.periodEnd) < new Date(formData.periodStart)) return setFormError('Period end cannot be before period start');
    try {
      setSaving(true);
      setFormError('');
      const result = await salesInternService.createEvaluation(formData);
      setShowAddModal(false);
      showOperationStatus('success', 'Evaluation created successfully');
      await loadData();
      if (result?.evaluation?.id) navigate(`/admin/dashboard/sales-interns/${result.evaluation.id}`);
    } catch (err) {
      setFormError(err.message || 'Failed to create evaluation');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleteBusy(true);
      await salesInternService.deleteEvaluation(deleteTarget.id);
      setEvaluations((prev) => prev.filter((e) => e.id !== deleteTarget.id));
      showOperationStatus('success', 'Evaluation deleted successfully');
      setDeleteTarget(null);
    } catch (err) {
      showOperationStatus('error', err.message || 'Failed to delete evaluation');
    } finally {
      setDeleteBusy(false);
    }
  };

  const inputStyle = {
    width: '100%', padding: '8px 12px', fontSize: 12, background: bg3,
    border: `1px solid ${border}`, borderRadius: 4, color: textC, outline: 'none',
  };
  const labelStyle = { ...bc(10, 700, { letterSpacing: 2, textTransform: 'uppercase', color: text2, display: 'block', marginBottom: 6 }) };

  const statCards = [
    { key: 'total', label: 'Total Evaluations', value: stats.total, icon: Users, color: ORG },
    { key: 'passed', label: 'Passed', value: stats.passed, icon: CheckCircle, color: '#4ade80' },
    { key: 'notPassed', label: 'Not Passed', value: stats.notPassed, icon: XCircle, color: '#e84040' },
    { key: 'pending', label: 'Pending Scoring', value: stats.pending, icon: Clock, color: '#fbbf24' },
  ];

  return (
    <div style={{ minHeight: '100vh', background: bg }}>
      <div style={{ background: bg2, borderBottom: `1px solid ${border}` }}>
        <div className="mx-auto px-4 sm:px-6 py-4">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div>
              <h1 style={{ ...bb(24, { color: ORG }) }}>Sales Business Reporting</h1>
              <p style={{ fontSize: 12, color: text2, marginTop: 4 }}>
                Track daily activity, leads, pipeline and final evaluation for every sales intern period
              </p>
            </div>
            <div className="flex items-center space-x-2">
              <motion.button whileHover={{ scale: 1.05 }} onClick={loadData} disabled={loading}
                style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 12px', fontSize: 12, background: bg3, border: `1px solid ${border}`, color: textC, borderRadius: 4, cursor: loading ? 'not-allowed' : 'pointer' }}>
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> <span className="hidden sm:inline">Refresh</span>
              </motion.button>
              <motion.button whileHover={{ scale: 1.05 }} onClick={openAddModal}
                style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 12px', fontSize: 12, background: ORG, border: `1px solid ${ORG}`, color: '#fff', borderRadius: 4, cursor: 'pointer', fontWeight: 600 }}>
                <Plus className="w-3.5 h-3.5" /> <span className="hidden sm:inline">New Evaluation</span>
              </motion.button>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto px-4 sm:px-6 py-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {statCards.map((card) => (
            <div key={card.key} style={{ background: bg2, border: `1px solid ${border}`, borderRadius: 4, padding: 12 }}>
              <div className="flex items-center space-x-2">
                <div style={{ padding: 8, borderRadius: 6, background: `${card.color}22`, color: card.color }}>
                  <card.icon className="w-4 h-4" />
                </div>
                <div className="flex-1">
                  <p style={bc(9, 700, { letterSpacing: 3, textTransform: 'uppercase', color: text2 })}>{card.label}</p>
                  <p style={bb(32, { color: card.color, lineHeight: 1 })}>{card.value}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div style={{ background: bg2, border: `1px solid ${border}`, borderRadius: 4, padding: 16 }}>
          <div className="relative max-w-md">
            <Search style={{ width: 16, height: 16, color: text3, position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
            <input type="text" placeholder="Search by intern or supervisor..." value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{ width: '100%', paddingLeft: 36, paddingRight: 16, paddingTop: 8, paddingBottom: 8, fontSize: 12, background: bg3, border: `1px solid ${border}`, borderRadius: 4, color: textC, outline: 'none' }} />
          </div>
        </div>

        {error && (
          <div style={{ background: 'rgba(232,64,64,.1)', border: '1px solid rgba(232,64,64,.3)', borderRadius: 4, padding: 16, color: '#e84040', fontSize: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
            <AlertCircle className="w-4 h-4 flex-shrink-0" /><span>{error}</span>
          </div>
        )}

        {loading ? (
          <div style={{ background: bg2, border: `1px solid ${border}`, borderRadius: 4, padding: 48, textAlign: 'center' }}>
            <div className="inline-flex items-center space-x-2">
              <div style={{ width: 20, height: 20, borderRadius: '50%', border: '2px solid transparent', borderTopColor: ORG }} className="animate-spin" />
              <span style={{ fontSize: 12, color: text2 }}>Loading evaluations...</span>
            </div>
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ background: bg2, border: `1px solid ${border}`, borderRadius: 4, padding: 48, textAlign: 'center' }}>
            <TrendingUp style={{ width: 48, height: 48, margin: '0 auto 16px', color: text3 }} />
            <p style={{ fontSize: 16, fontWeight: 600, color: textC, marginBottom: 8 }}>
              {evaluations.length ? 'No Matches Found' : 'No Evaluations Yet'}
            </p>
            <p style={{ fontSize: 12, color: text2 }}>
              {evaluations.length ? 'Try a different search.' : 'Create the first sales business evaluation period to get started.'}
            </p>
          </div>
        ) : (
          <div style={{ background: bg2, border: `1px solid ${border}`, borderRadius: 4, overflow: 'hidden' }}>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead style={{ background: bg3 }}>
                  <tr>
                    <th className="text-left py-2 px-3" style={bc(10, 700, { letterSpacing: 2, textTransform: 'uppercase', color: text2 })}>Business</th>
                    <th className="text-left py-2 px-3 hidden md:table-cell" style={bc(10, 700, { letterSpacing: 2, textTransform: 'uppercase', color: text2 })}>Supervisor</th>
                    <th className="text-left py-2 px-3 hidden lg:table-cell" style={bc(10, 700, { letterSpacing: 2, textTransform: 'uppercase', color: text2 })}>Period</th>
                    <th className="text-left py-2 px-3 hidden xl:table-cell" style={bc(10, 700, { letterSpacing: 2, textTransform: 'uppercase', color: text2 })}>Leads / Pipeline</th>
                    <th className="text-left py-2 px-3" style={bc(10, 700, { letterSpacing: 2, textTransform: 'uppercase', color: text2 })}>Result</th>
                    <th className="text-right py-2 px-3" style={bc(10, 700, { letterSpacing: 2, textTransform: 'uppercase', color: text2 })}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((ev) => {
                    const result = RESULT_META[ev.dashboard?.finalResult] || RESULT_META.PENDING;
                    return (
                      <tr key={ev.id} style={{ background: bg2, borderBottom: `1px solid ${border}` }}
                        onMouseEnter={(e) => (e.currentTarget.style.background = bg3)}
                        onMouseLeave={(e) => (e.currentTarget.style.background = bg2)}>
                        <td className="py-2 px-3">
                          <div style={{ fontWeight: 600, color: textC }}>{ev.internName}</div>
                          <div style={{ fontSize: 11, color: text2 }} className="lg:hidden">{toDateInput(ev.periodStart)} – {toDateInput(ev.periodEnd)}</div>
                        </td>
                        <td className="py-2 px-3 hidden md:table-cell" style={{ color: text2 }}>{ev.supervisorName || '—'}</td>
                        <td className="py-2 px-3 hidden lg:table-cell" style={{ color: text2 }}>{toDateInput(ev.periodStart)} – {toDateInput(ev.periodEnd)}</td>
                        <td className="py-2 px-3 hidden xl:table-cell" style={{ color: text2 }}>{ev.leadCount} leads · {ev.pipelineCount} pipeline</td>
                        <td className="py-2 px-3">
                          <span style={{ display: 'inline-flex', alignItems: 'center', padding: '2px 8px', borderRadius: 4, fontSize: 11, fontWeight: 600, background: result.bg, color: result.color }}>
                            {result.label}
                          </span>
                        </td>
                        <td className="py-2 px-3">
                          <div className="flex items-center justify-end space-x-1">
                            <motion.button whileHover={{ scale: 1.1 }} onClick={() => navigate(`/admin/dashboard/sales-interns/${ev.id}`)} title="View / Manage"
                              style={{ padding: 6, borderRadius: 4, background: bg3, border: `1px solid ${border}`, color: textC, cursor: 'pointer', display: 'flex' }}>
                              <Eye className="w-3.5 h-3.5" />
                            </motion.button>
                            <motion.button whileHover={{ scale: 1.1 }} onClick={() => setDeleteTarget(ev)} title="Delete"
                              style={{ padding: 6, borderRadius: 4, background: 'rgba(232,64,64,.1)', border: '1px solid rgba(232,64,64,.3)', color: '#e84040', cursor: 'pointer', display: 'flex' }}>
                              <Trash2 className="w-3.5 h-3.5" />
                            </motion.button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Create evaluation modal */}
      <AnimatePresence>
        {showAddModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onMouseDown={(e) => { if (e.target === e.currentTarget && !saving) setShowAddModal(false); }}
            style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.75)', zIndex: 60, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
            <motion.div initial={{ scale: 0.96, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.96, opacity: 0 }}
              style={{ width: '100%', maxWidth: 480, maxHeight: '90vh', overflowY: 'auto', background: bg2, border: `1px solid ${border}`, borderRadius: 4 }}>
              <div style={{ padding: '16px 24px', background: bg3, borderBottom: `1px solid ${border}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h3 style={{ fontSize: 18, fontWeight: 600, color: textC }}>New Evaluation</h3>
                  <p style={{ fontSize: 12, color: text2, marginTop: 2 }}>One period for one business</p>
                </div>
                <button onClick={() => !saving && setShowAddModal(false)} style={{ padding: 8, borderRadius: 4, background: bg2, border: `1px solid ${border}`, color: textC, cursor: 'pointer', display: 'flex' }}>
                  <X size={16} />
                </button>
              </div>
              <form onSubmit={handleCreate} style={{ padding: 24 }}>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                  <div>
                    <label style={labelStyle}>Business Name *</label>
                    <input value={formData.internName} onChange={(e) => setFormData((f) => ({ ...f, internName: e.target.value }))} style={inputStyle} autoFocus />
                  </div>
                  <div>
                    <label style={labelStyle}>Supervisor</label>
                    <input value={formData.supervisorName} onChange={(e) => setFormData((f) => ({ ...f, supervisorName: e.target.value }))} style={inputStyle} />
                  </div>
                  <div>
                    <label style={labelStyle}>Period Start *</label>
                    <input type="date" value={formData.periodStart} onChange={(e) => setFormData((f) => ({ ...f, periodStart: e.target.value }))} style={inputStyle} />
                  </div>
                  <div>
                    <label style={labelStyle}>Period End *</label>
                    <input type="date" value={formData.periodEnd} onChange={(e) => setFormData((f) => ({ ...f, periodEnd: e.target.value }))} style={inputStyle} />
                  </div>
                </div>

                <p style={{ ...labelStyle, marginBottom: 8 }}>Weekly Targets</p>
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div>
                    <label style={labelStyle}>Qualified Leads</label>
                    <input type="number" min="0" value={formData.targetQualifiedLeads} onChange={(e) => setFormData((f) => ({ ...f, targetQualifiedLeads: parseInt(e.target.value, 10) || 0 }))} style={inputStyle} />
                  </div>
                  <div>
                    <label style={labelStyle}>Signed Contracts</label>
                    <input type="number" min="0" value={formData.targetSignedContracts} onChange={(e) => setFormData((f) => ({ ...f, targetSignedContracts: parseInt(e.target.value, 10) || 0 }))} style={inputStyle} />
                  </div>
                  <div>
                    <label style={labelStyle}>Business Contacts</label>
                    <input type="number" min="0" value={formData.targetBusinessContacts} onChange={(e) => setFormData((f) => ({ ...f, targetBusinessContacts: parseInt(e.target.value, 10) || 0 }))} style={inputStyle} />
                  </div>
                  <div>
                    <label style={labelStyle}>Product Demos</label>
                    <input type="number" min="0" value={formData.targetProductDemos} onChange={(e) => setFormData((f) => ({ ...f, targetProductDemos: parseInt(e.target.value, 10) || 0 }))} style={inputStyle} />
                  </div>
                </div>

                {formError && (
                  <div style={{ background: 'rgba(232,64,64,.1)', border: '1px solid rgba(232,64,64,.3)', borderRadius: 4, padding: '10px 12px', color: '#e84040', fontSize: 12, marginBottom: 14 }}>
                    {formError}
                  </div>
                )}

                <div className="flex items-center justify-end gap-2">
                  <button type="button" onClick={() => setShowAddModal(false)} disabled={saving}
                    style={{ padding: '8px 16px', fontSize: 12, fontWeight: 600, background: bg3, border: `1px solid ${border}`, color: textC, borderRadius: 4, cursor: saving ? 'not-allowed' : 'pointer' }}>
                    Cancel
                  </button>
                  <button type="submit" disabled={saving}
                    style={{ padding: '8px 16px', fontSize: 12, fontWeight: 600, background: ORG, border: `1px solid ${ORG}`, color: '#fff', borderRadius: 4, cursor: saving ? 'not-allowed' : 'pointer', opacity: saving ? 0.7 : 1 }}>
                    {saving ? 'Creating...' : 'Create Evaluation'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete confirmation modal */}
      <AnimatePresence>
        {deleteTarget && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onMouseDown={(e) => { if (e.target === e.currentTarget && !deleteBusy) setDeleteTarget(null); }}
            style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.75)', zIndex: 60, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
            <motion.div initial={{ scale: 0.96, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.96, opacity: 0 }}
              style={{ width: '100%', maxWidth: 420, background: bg2, border: `1px solid ${border}`, borderRadius: 4, overflow: 'hidden' }}>
              <div style={{ padding: 24, textAlign: 'center' }}>
                <div style={{ width: 48, height: 48, borderRadius: '50%', background: 'rgba(232,64,64,.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
                  <AlertCircle className="w-6 h-6" style={{ color: '#e84040' }} />
                </div>
                <h2 style={{ fontSize: 16, fontWeight: 600, color: textC, marginBottom: 8 }}>Delete Evaluation</h2>
                <p style={{ fontSize: 13, color: text2 }}>
                  Delete <strong style={{ color: textC }}>{deleteTarget.internName}</strong>'s evaluation and all its daily activity, leads and pipeline entries? This cannot be undone.
                </p>
              </div>
              <div className="flex items-center justify-center gap-3 pb-6 px-6">
                <button type="button" onClick={() => setDeleteTarget(null)} disabled={deleteBusy}
                  style={{ flex: 1, padding: '10px 16px', fontSize: 13, fontWeight: 600, background: bg3, border: `1px solid ${border}`, color: textC, borderRadius: 4, cursor: deleteBusy ? 'not-allowed' : 'pointer' }}>
                  Cancel
                </button>
                <button type="button" onClick={confirmDelete} disabled={deleteBusy}
                  style={{ flex: 1, padding: '10px 16px', fontSize: 13, fontWeight: 600, background: '#e84040', border: '1px solid #e84040', color: '#fff', borderRadius: 4, cursor: deleteBusy ? 'not-allowed' : 'pointer', opacity: deleteBusy ? 0.7 : 1 }}>
                  {deleteBusy ? 'Deleting...' : 'Yes, Delete'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Toast */}
      <AnimatePresence>
        {operationStatus && (
          <motion.div initial={{ opacity: 0, y: -20, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -20, scale: 0.95 }}
            style={{ position: 'fixed', top: 16, right: 16, zIndex: 70 }}>
            <div style={{
              display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px', borderRadius: 4, fontSize: 12,
              background: operationStatus.type === 'success' ? 'rgba(74,222,128,.15)' : 'rgba(232,64,64,.15)',
              border: `1px solid ${operationStatus.type === 'success' ? 'rgba(74,222,128,.3)' : 'rgba(232,64,64,.3)'}`,
              color: operationStatus.type === 'success' ? '#4ade80' : '#e84040', boxShadow: '0 4px 24px rgba(0,0,0,.25)',
            }}>
              {operationStatus.type === 'success' ? <CheckCircle style={{ width: 16, height: 16 }} /> : <XCircle style={{ width: 16, height: 16 }} />}
              <span style={{ fontWeight: 600 }}>{operationStatus.message}</span>
              <button onClick={() => setOperationStatus(null)} style={{ marginLeft: 8, background: 'none', border: 'none', cursor: 'pointer', color: 'inherit', display: 'flex' }}>
                <X style={{ width: 14, height: 14 }} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
