import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Plus, Pencil, Trash2, Loader2, X, Target, CheckCircle, XCircle,
  AlertCircle, ClipboardList, Users, TrendingUp, Award, Save,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import salesInternService from '../../services/salesInternService';
import { useDashboardTheme } from '../../utils/dashboardTheme';
import { ORG, TEAL, bb, bc, ba } from '../../utils/homeConstants';

const LEAD_STATUSES = [
  { value: 'NEW', label: 'New' },
  { value: 'CONTACTED', label: 'Contacted' },
  { value: 'QUALIFIED', label: 'Qualified' },
  { value: 'NOT_INTERESTED', label: 'Not Interested' },
  { value: 'CONVERTED', label: 'Converted' },
];

const PIPELINE_STAGES = [
  { value: 'PROSPECTING', label: 'Prospecting' },
  { value: 'CONTACTED', label: 'Contacted' },
  { value: 'NEGOTIATION', label: 'Negotiation' },
  { value: 'SIGNED', label: 'Signed' },
  { value: 'LOST', label: 'Lost' },
];

const STAGE_COLORS = {
  NEW: TEAL, CONTACTED: TEAL, QUALIFIED: '#4ade80', NOT_INTERESTED: '#e84040', CONVERTED: '#4ade80',
  PROSPECTING: TEAL, NEGOTIATION: '#fbbf24', SIGNED: '#4ade80', LOST: '#e84040',
};

const toDateInput = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '');
const money = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'RWF' }).format(n || 0);

// ─── Shared bits ───────────────────────────────────────

function Badge({ theme, value, meta }) {
  const label = meta.find((m) => m.value === value)?.label || value;
  const color = STAGE_COLORS[value] || theme.text2;
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', padding: '2px 8px', borderRadius: 4, fontSize: 11, fontWeight: 600, background: `${color}22`, color }}>
      {label}
    </span>
  );
}

function Modal({ theme, title, onClose, children, width = 520 }) {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
      style={{ position: 'fixed', inset: 0, zIndex: 60, background: 'rgba(0,0,0,.75)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <motion.div initial={{ scale: 0.96, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.96, opacity: 0 }}
        style={{ width: '100%', maxWidth: width, maxHeight: '90vh', overflowY: 'auto', background: theme.bg2, border: `1px solid ${theme.border}`, borderRadius: 4 }}>
        <div style={{ padding: '16px 24px', background: theme.bg3, borderBottom: `1px solid ${theme.border}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ fontSize: 16, fontWeight: 600, color: theme.textC }}>{title}</h3>
          <button onClick={onClose} style={{ padding: 8, borderRadius: 4, background: theme.bg2, border: `1px solid ${theme.border}`, color: theme.textC, cursor: 'pointer', display: 'flex' }}>
            <X size={16} />
          </button>
        </div>
        <div style={{ padding: 24 }}>{children}</div>
      </motion.div>
    </motion.div>
  );
}

const field = (theme) => ({ marginBottom: 14 });
const labelStyle = (theme) => ({ ...bc(10, 700, { letterSpacing: 2, textTransform: 'uppercase', color: theme.text2, display: 'block', marginBottom: 6 }) });
const inputStyle = (theme) => ({ width: '100%', padding: '8px 12px', fontSize: 13, background: theme.bg3, border: `1px solid ${theme.border}`, borderRadius: 4, color: theme.textC, outline: 'none' });

function Field({ theme, label, children }) {
  return <div style={field(theme)}><label style={labelStyle(theme)}>{label}</label>{children}</div>;
}

function FormActions({ theme, onCancel, saving, label = 'Save' }) {
  return (
    <div className="flex items-center justify-end gap-2" style={{ marginTop: 4 }}>
      <button type="button" onClick={onCancel} disabled={saving}
        style={{ padding: '8px 16px', fontSize: 12, fontWeight: 600, background: theme.bg3, border: `1px solid ${theme.border}`, color: theme.textC, borderRadius: 4, cursor: saving ? 'not-allowed' : 'pointer' }}>
        Cancel
      </button>
      <button type="submit" disabled={saving}
        style={{ padding: '8px 16px', fontSize: 12, fontWeight: 600, background: ORG, border: `1px solid ${ORG}`, color: '#fff', borderRadius: 4, cursor: saving ? 'not-allowed' : 'pointer', opacity: saving ? 0.7 : 1, display: 'flex', alignItems: 'center', gap: 6 }}>
        {saving && <Loader2 size={14} className="animate-spin" />} {saving ? 'Saving...' : label}
      </button>
    </div>
  );
}

// ─── Edit header details modal ────────────────────────

function EditDetailsModal({ theme, evaluation, onClose, onSave }) {
  const [form, setForm] = useState({
    internName: evaluation.internName || '',
    supervisorName: evaluation.supervisorName || '',
    periodStart: toDateInput(evaluation.periodStart),
    periodEnd: toDateInput(evaluation.periodEnd),
    targetQualifiedLeads: evaluation.targetQualifiedLeads,
    targetSignedContracts: evaluation.targetSignedContracts,
    targetBusinessContacts: evaluation.targetBusinessContacts,
    targetProductDemos: evaluation.targetProductDemos,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    if (!form.internName.trim()) return setError('Business name is required');
    setSaving(true);
    setError('');
    try {
      await onSave(form);
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  return (
    <Modal theme={theme} title="Edit Evaluation Details" onClose={onClose}>
      <form onSubmit={submit}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field theme={theme} label="Business Name *"><input value={form.internName} onChange={(e) => setForm((f) => ({ ...f, internName: e.target.value }))} style={inputStyle(theme)} autoFocus /></Field>
          <Field theme={theme} label="Supervisor"><input value={form.supervisorName} onChange={(e) => setForm((f) => ({ ...f, supervisorName: e.target.value }))} style={inputStyle(theme)} /></Field>
          <Field theme={theme} label="Period Start"><input type="date" value={form.periodStart} onChange={(e) => setForm((f) => ({ ...f, periodStart: e.target.value }))} style={inputStyle(theme)} /></Field>
          <Field theme={theme} label="Period End"><input type="date" value={form.periodEnd} onChange={(e) => setForm((f) => ({ ...f, periodEnd: e.target.value }))} style={inputStyle(theme)} /></Field>
          <Field theme={theme} label="Target: Qualified Leads"><input type="number" min="0" value={form.targetQualifiedLeads} onChange={(e) => setForm((f) => ({ ...f, targetQualifiedLeads: parseInt(e.target.value, 10) || 0 }))} style={inputStyle(theme)} /></Field>
          <Field theme={theme} label="Target: Signed Contracts"><input type="number" min="0" value={form.targetSignedContracts} onChange={(e) => setForm((f) => ({ ...f, targetSignedContracts: parseInt(e.target.value, 10) || 0 }))} style={inputStyle(theme)} /></Field>
          <Field theme={theme} label="Target: Business Contacts"><input type="number" min="0" value={form.targetBusinessContacts} onChange={(e) => setForm((f) => ({ ...f, targetBusinessContacts: parseInt(e.target.value, 10) || 0 }))} style={inputStyle(theme)} /></Field>
          <Field theme={theme} label="Target: Product Demos"><input type="number" min="0" value={form.targetProductDemos} onChange={(e) => setForm((f) => ({ ...f, targetProductDemos: parseInt(e.target.value, 10) || 0 }))} style={inputStyle(theme)} /></Field>
        </div>
        {error && <div style={{ background: 'rgba(232,64,64,.1)', border: '1px solid rgba(232,64,64,.3)', borderRadius: 4, padding: 10, color: '#e84040', fontSize: 12, marginBottom: 14 }}>{error}</div>}
        <FormActions theme={theme} onCancel={onClose} saving={saving} />
      </form>
    </Modal>
  );
}

// ─── Daily activity modal ──────────────────────────────

function DailyActivityModal({ theme, initial, onClose, onSave }) {
  const [form, setForm] = useState(initial || {
    date: toDateInput(new Date()), businessesContacted: 0, qualifiedLeads: 0, productDemos: 0,
    followUps: 0, contractsSigned: 0, salesValue: 0, notes: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const num = (k) => (e) => setForm((f) => ({ ...f, [k]: parseInt(e.target.value, 10) || 0 }));

  const submit = async (e) => {
    e.preventDefault();
    if (!form.date) return setError('Date is required');
    setSaving(true);
    setError('');
    try { await onSave(form); } catch (err) { setError(err.message); setSaving(false); }
  };

  return (
    <Modal theme={theme} title={initial ? 'Edit Daily Activity' : 'Log Daily Activity'} onClose={onClose}>
      <form onSubmit={submit}>
        <Field theme={theme} label="Date *"><input type="date" value={toDateInput(form.date)} onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))} style={inputStyle(theme)} autoFocus /></Field>
        <div className="grid grid-cols-2 gap-4">
          <Field theme={theme} label="Businesses Contacted"><input type="number" min="0" value={form.businessesContacted} onChange={num('businessesContacted')} style={inputStyle(theme)} /></Field>
          <Field theme={theme} label="Qualified Leads"><input type="number" min="0" value={form.qualifiedLeads} onChange={num('qualifiedLeads')} style={inputStyle(theme)} /></Field>
          <Field theme={theme} label="Product Demos"><input type="number" min="0" value={form.productDemos} onChange={num('productDemos')} style={inputStyle(theme)} /></Field>
          <Field theme={theme} label="Follow-ups"><input type="number" min="0" value={form.followUps} onChange={num('followUps')} style={inputStyle(theme)} /></Field>
          <Field theme={theme} label="Contracts Signed"><input type="number" min="0" value={form.contractsSigned} onChange={num('contractsSigned')} style={inputStyle(theme)} /></Field>
          <Field theme={theme} label="Sales Value (RWF)"><input type="number" min="0" value={form.salesValue} onChange={(e) => setForm((f) => ({ ...f, salesValue: parseFloat(e.target.value) || 0 }))} style={inputStyle(theme)} /></Field>
        </div>
        <Field theme={theme} label="Key Notes / Challenges"><textarea rows={3} value={form.notes || ''} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} style={{ ...inputStyle(theme), resize: 'vertical' }} /></Field>
        {error && <div style={{ background: 'rgba(232,64,64,.1)', border: '1px solid rgba(232,64,64,.3)', borderRadius: 4, padding: 10, color: '#e84040', fontSize: 12, marginBottom: 14 }}>{error}</div>}
        <FormActions theme={theme} onCancel={onClose} saving={saving} />
      </form>
    </Modal>
  );
}

// ─── Lead modal ────────────────────────────────────────

function LeadModal({ theme, initial, onClose, onSave }) {
  const [form, setForm] = useState(initial || {
    businessName: '', contactPerson: '', contactInfo: '', businessType: '', opportunity: '',
    isDecisionMaker: '', nextAction: '', nextActionDate: '', status: 'NEW',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    if (!form.businessName.trim()) return setError('Business name is required');
    setSaving(true);
    setError('');
    try { await onSave(form); } catch (err) { setError(err.message); setSaving(false); }
  };

  return (
    <Modal theme={theme} title={initial ? 'Edit Lead' : 'Add Lead'} onClose={onClose}>
      <form onSubmit={submit}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field theme={theme} label="Business Name *"><input value={form.businessName} onChange={(e) => setForm((f) => ({ ...f, businessName: e.target.value }))} style={inputStyle(theme)} autoFocus /></Field>
          <Field theme={theme} label="Contact Person"><input value={form.contactPerson || ''} onChange={(e) => setForm((f) => ({ ...f, contactPerson: e.target.value }))} style={inputStyle(theme)} /></Field>
          <Field theme={theme} label="Phone / Email"><input value={form.contactInfo || ''} onChange={(e) => setForm((f) => ({ ...f, contactInfo: e.target.value }))} style={inputStyle(theme)} /></Field>
          <Field theme={theme} label="Business Type"><input value={form.businessType || ''} onChange={(e) => setForm((f) => ({ ...f, businessType: e.target.value }))} style={inputStyle(theme)} /></Field>
          <Field theme={theme} label="Decision Maker?">
            <select value={form.isDecisionMaker === true ? 'yes' : form.isDecisionMaker === false ? 'no' : ''} onChange={(e) => setForm((f) => ({ ...f, isDecisionMaker: e.target.value === '' ? '' : e.target.value === 'yes' }))} style={inputStyle(theme)}>
              <option value="">Unknown</option><option value="yes">Yes</option><option value="no">No</option>
            </select>
          </Field>
          <Field theme={theme} label="Lead Status">
            <select value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))} style={inputStyle(theme)}>
              {LEAD_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </Field>
        </div>
        <Field theme={theme} label="Need / Opportunity"><textarea rows={2} value={form.opportunity || ''} onChange={(e) => setForm((f) => ({ ...f, opportunity: e.target.value }))} style={{ ...inputStyle(theme), resize: 'vertical' }} /></Field>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field theme={theme} label="Next Action"><input value={form.nextAction || ''} onChange={(e) => setForm((f) => ({ ...f, nextAction: e.target.value }))} style={inputStyle(theme)} /></Field>
          <Field theme={theme} label="Next Action Date"><input type="date" value={toDateInput(form.nextActionDate)} onChange={(e) => setForm((f) => ({ ...f, nextActionDate: e.target.value }))} style={inputStyle(theme)} /></Field>
        </div>
        {error && <div style={{ background: 'rgba(232,64,64,.1)', border: '1px solid rgba(232,64,64,.3)', borderRadius: 4, padding: 10, color: '#e84040', fontSize: 12, marginBottom: 14 }}>{error}</div>}
        <FormActions theme={theme} onCancel={onClose} saving={saving} />
      </form>
    </Modal>
  );
}

// ─── Pipeline modal ────────────────────────────────────

function PipelineModal({ theme, initial, onClose, onSave }) {
  const [form, setForm] = useState(initial || {
    businessName: '', contactPerson: '', contactInfo: '', productPackage: '',
    potentialValue: 0, stage: 'PROSPECTING', expectedCloseDate: '', notes: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    if (!form.businessName.trim()) return setError('Business name is required');
    setSaving(true);
    setError('');
    try { await onSave(form); } catch (err) { setError(err.message); setSaving(false); }
  };

  return (
    <Modal theme={theme} title={initial ? 'Edit Pipeline Entry' : 'Add Pipeline Entry'} onClose={onClose}>
      <form onSubmit={submit}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field theme={theme} label="Business Name *"><input value={form.businessName} onChange={(e) => setForm((f) => ({ ...f, businessName: e.target.value }))} style={inputStyle(theme)} autoFocus /></Field>
          <Field theme={theme} label="Contact Person"><input value={form.contactPerson || ''} onChange={(e) => setForm((f) => ({ ...f, contactPerson: e.target.value }))} style={inputStyle(theme)} /></Field>
          <Field theme={theme} label="Phone / Email"><input value={form.contactInfo || ''} onChange={(e) => setForm((f) => ({ ...f, contactInfo: e.target.value }))} style={inputStyle(theme)} /></Field>
          <Field theme={theme} label="Product / Package"><input value={form.productPackage || ''} onChange={(e) => setForm((f) => ({ ...f, productPackage: e.target.value }))} style={inputStyle(theme)} /></Field>
          <Field theme={theme} label="Potential Value (RWF)"><input type="number" min="0" value={form.potentialValue} onChange={(e) => setForm((f) => ({ ...f, potentialValue: parseFloat(e.target.value) || 0 }))} style={inputStyle(theme)} /></Field>
          <Field theme={theme} label="Sales Stage">
            <select value={form.stage} onChange={(e) => setForm((f) => ({ ...f, stage: e.target.value }))} style={inputStyle(theme)}>
              {PIPELINE_STAGES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </Field>
          <Field theme={theme} label="Expected Close Date"><input type="date" value={toDateInput(form.expectedCloseDate)} onChange={(e) => setForm((f) => ({ ...f, expectedCloseDate: e.target.value }))} style={inputStyle(theme)} /></Field>
        </div>
        <Field theme={theme} label="Notes / Next Step"><textarea rows={2} value={form.notes || ''} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} style={{ ...inputStyle(theme), resize: 'vertical' }} /></Field>
        {error && <div style={{ background: 'rgba(232,64,64,.1)', border: '1px solid rgba(232,64,64,.3)', borderRadius: 4, padding: 10, color: '#e84040', fontSize: 12, marginBottom: 14 }}>{error}</div>}
        <FormActions theme={theme} onCancel={onClose} saving={saving} />
      </form>
    </Modal>
  );
}

// ─── Page ──────────────────────────────────────────────

export default function SalesInternDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const theme = useDashboardTheme();
  const { bg, bg2, bg3, textC, text2, text3, border } = theme;

  const [evaluation, setEvaluation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [operationStatus, setOperationStatus] = useState(null);

  const [showEditDetails, setShowEditDetails] = useState(false);
  const [dailyModal, setDailyModal] = useState(null); // null | 'new' | entry
  const [leadModal, setLeadModal] = useState(null);
  const [pipelineModal, setPipelineModal] = useState(null);
  const [finalForm, setFinalForm] = useState(null);
  const [savingFinal, setSavingFinal] = useState(false);

  const showOperationStatus = (type, message, duration = 3000) => {
    setOperationStatus({ type, message });
    window.setTimeout(() => setOperationStatus(null), duration);
  };

  const load = async () => {
    try {
      setLoading(true);
      const data = await salesInternService.getEvaluation(id);
      setEvaluation(data);
      setFinalForm({
        productKnowledgeScore: data.productKnowledgeScore ?? '',
        leadGenScore: data.leadGenScore ?? '',
        salesConversionScore: data.salesConversionScore ?? '',
        evaluationDate: toDateInput(data.evaluationDate),
        evaluationComments: data.evaluationComments || '',
        supervisorRecommendation: data.supervisorRecommendation || '',
      });
      setError('');
    } catch (err) {
      setError(err.message || 'Failed to load evaluation');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [id]);

  const saveDetails = async (form) => {
    await salesInternService.updateEvaluation(id, form);
    setShowEditDetails(false);
    showOperationStatus('success', 'Details updated');
    await load();
  };

  const saveDaily = async (form) => {
    if (dailyModal === 'new') await salesInternService.addDailyActivity(id, form);
    else await salesInternService.updateDailyActivity(dailyModal.id, form);
    setDailyModal(null);
    showOperationStatus('success', 'Daily activity saved');
    await load();
  };
  const deleteDaily = async (entry) => {
    if (!window.confirm('Delete this daily activity entry?')) return;
    try { await salesInternService.deleteDailyActivity(entry.id); showOperationStatus('success', 'Entry deleted'); await load(); }
    catch (err) { showOperationStatus('error', err.message); }
  };

  const saveLead = async (form) => {
    if (leadModal === 'new') await salesInternService.addLead(id, form);
    else await salesInternService.updateLead(leadModal.id, form);
    setLeadModal(null);
    showOperationStatus('success', 'Lead saved');
    await load();
  };
  const deleteLead = async (lead) => {
    if (!window.confirm(`Delete lead "${lead.businessName}"?`)) return;
    try { await salesInternService.deleteLead(lead.id); showOperationStatus('success', 'Lead deleted'); await load(); }
    catch (err) { showOperationStatus('error', err.message); }
  };

  const savePipeline = async (form) => {
    if (pipelineModal === 'new') await salesInternService.addPipelineEntry(id, form);
    else await salesInternService.updatePipelineEntry(pipelineModal.id, form);
    setPipelineModal(null);
    showOperationStatus('success', 'Pipeline entry saved');
    await load();
  };
  const deletePipeline = async (entry) => {
    if (!window.confirm(`Delete pipeline entry "${entry.businessName}"?`)) return;
    try { await salesInternService.deletePipelineEntry(entry.id); showOperationStatus('success', 'Entry deleted'); await load(); }
    catch (err) { showOperationStatus('error', err.message); }
  };

  const saveFinal = async (e) => {
    e.preventDefault();
    try {
      setSavingFinal(true);
      await salesInternService.updateEvaluation(id, finalForm);
      showOperationStatus('success', 'Final evaluation saved');
      await load();
    } catch (err) {
      showOperationStatus('error', err.message);
    } finally {
      setSavingFinal(false);
    }
  };

  const thStyle = { ...bc(10, 700, { letterSpacing: 2, textTransform: 'uppercase', color: text2 }) };
  const panelStyle = { background: bg2, border: `1px solid ${border}`, borderRadius: 4, overflow: 'hidden' };

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Loader2 className="animate-spin" style={{ color: ORG }} />
      </div>
    );
  }

  if (error || !evaluation) {
    return (
      <div style={{ minHeight: '100vh', background: bg, padding: 24 }}>
        <div style={{ background: 'rgba(232,64,64,.1)', border: '1px solid rgba(232,64,64,.3)', borderRadius: 4, padding: 16, color: '#e84040', fontSize: 13 }}>
          {error || 'Evaluation not found'}
        </div>
        <button onClick={() => navigate('/admin/dashboard/sales-interns')} style={{ marginTop: 16, display: 'flex', alignItems: 'center', gap: 6, padding: '8px 16px', fontSize: 12, background: bg3, border: `1px solid ${border}`, color: textC, borderRadius: 4, cursor: 'pointer' }}>
          <ArrowLeft size={14} /> Back
        </button>
      </div>
    );
  }

  const result = evaluation.dashboard?.finalResult;
  const resultMeta = {
    PASSED: { label: 'Passed', color: '#4ade80' }, NOT_PASSED: { label: 'Not Passed', color: '#e84040' }, PENDING: { label: 'Pending', color: '#fbbf24' },
  }[result] || { label: 'Pending', color: '#fbbf24' };

  return (
    <div style={{ minHeight: '100vh', background: bg }}>
      <div style={{ background: bg2, borderBottom: `1px solid ${border}` }}>
        <div className="mx-auto px-4 sm:px-6 py-4">
          <div className="flex items-center gap-4 flex-wrap">
            <button onClick={() => navigate('/admin/dashboard/sales-interns')}
              className="flex items-center gap-2"
              style={{ padding: '8px 14px', fontSize: 12, fontWeight: 600, background: bg3, border: `1px solid ${border}`, color: textC, borderRadius: 4, cursor: 'pointer' }}>
              <ArrowLeft size={14} /> Back
            </button>
            <div className="flex-1">
              <h1 style={{ ...bb(24, { color: ORG }) }}>{evaluation.internName}</h1>
              <p style={{ fontSize: 12, color: text2, marginTop: 4 }}>
                {evaluation.supervisorName ? `Supervisor: ${evaluation.supervisorName} · ` : ''}
                {toDateInput(evaluation.periodStart)} – {toDateInput(evaluation.periodEnd)}
              </p>
            </div>
            <button onClick={() => setShowEditDetails(true)}
              className="flex items-center gap-2"
              style={{ padding: '8px 14px', fontSize: 12, fontWeight: 600, background: bg3, border: `1px solid ${border}`, color: textC, borderRadius: 4, cursor: 'pointer' }}>
              <Pencil size={14} /> Edit Details
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* KPI dashboard */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {evaluation.dashboard.kpis.map((k) => (
            <div key={k.key} style={{ background: bg2, border: `1px solid ${border}`, borderRadius: 4, padding: 16 }}>
              <p style={{ ...bc(9, 700, { letterSpacing: 2, textTransform: 'uppercase', color: text2 }) }}>{k.label}</p>
              <p style={{ ...bb(32, { color: ORG, lineHeight: 1, marginTop: 6 }) }}>{k.actual} <span style={{ fontSize: 16, color: text2 }}>/ {k.target}</span></p>
              <div style={{ marginTop: 8, height: 4, borderRadius: 2, background: bg3, overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${Math.min(k.achievement, 100)}%`, background: k.achievement >= 100 ? '#4ade80' : ORG }} />
              </div>
              <p style={{ fontSize: 11, color: text2, marginTop: 6 }}>{k.achievement}% · {k.status}</p>
            </div>
          ))}
        </div>

        {/* Daily Activity */}
        <div style={panelStyle}>
          <div className="flex items-center justify-between p-4" style={{ borderBottom: `1px solid ${border}` }}>
            <div className="flex items-center gap-2"><ClipboardList className="w-4 h-4" style={{ color: ORG }} /><h3 style={{ fontSize: 14, fontWeight: 700, color: textC }}>Daily Activity</h3></div>
            <button onClick={() => setDailyModal('new')} className="flex items-center gap-1" style={{ padding: '6px 10px', fontSize: 11, fontWeight: 600, background: ORG, border: `1px solid ${ORG}`, color: '#fff', borderRadius: 4, cursor: 'pointer' }}><Plus size={13} /> Log Day</button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead style={{ background: bg3 }}>
                <tr>
                  <th className="text-left py-2 px-3" style={thStyle}>Date</th>
                  <th className="text-left py-2 px-3" style={thStyle}>Contacts</th>
                  <th className="text-left py-2 px-3" style={thStyle}>Leads</th>
                  <th className="text-left py-2 px-3" style={thStyle}>Demos</th>
                  <th className="text-left py-2 px-3 hidden md:table-cell" style={thStyle}>Follow-ups</th>
                  <th className="text-left py-2 px-3" style={thStyle}>Contracts</th>
                  <th className="text-left py-2 px-3 hidden lg:table-cell" style={thStyle}>Sales Value</th>
                  <th className="text-right py-2 px-3" style={thStyle}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {evaluation.dailyActivities.length === 0 ? (
                  <tr><td colSpan={8} className="text-center py-6" style={{ color: text3 }}>No daily activity logged yet.</td></tr>
                ) : evaluation.dailyActivities.map((d) => (
                  <tr key={d.id} style={{ borderBottom: `1px solid ${border}` }}>
                    <td className="py-2 px-3" style={{ color: textC, fontWeight: 600 }}>{toDateInput(d.date)}</td>
                    <td className="py-2 px-3" style={{ color: text2 }}>{d.businessesContacted}</td>
                    <td className="py-2 px-3" style={{ color: text2 }}>{d.qualifiedLeads}</td>
                    <td className="py-2 px-3" style={{ color: text2 }}>{d.productDemos}</td>
                    <td className="py-2 px-3 hidden md:table-cell" style={{ color: text2 }}>{d.followUps}</td>
                    <td className="py-2 px-3" style={{ color: text2 }}>{d.contractsSigned}</td>
                    <td className="py-2 px-3 hidden lg:table-cell" style={{ color: text2 }}>{money(d.salesValue)}</td>
                    <td className="py-2 px-3">
                      <div className="flex items-center justify-end space-x-1">
                        <button onClick={() => setDailyModal(d)} style={{ padding: 6, borderRadius: 4, background: bg3, border: `1px solid ${border}`, color: textC, cursor: 'pointer', display: 'flex' }}><Pencil size={13} /></button>
                        <button onClick={() => deleteDaily(d)} style={{ padding: 6, borderRadius: 4, background: 'rgba(232,64,64,.1)', border: '1px solid rgba(232,64,64,.3)', color: '#e84040', cursor: 'pointer', display: 'flex' }}><Trash2 size={13} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Lead Register */}
        <div style={panelStyle}>
          <div className="flex items-center justify-between p-4" style={{ borderBottom: `1px solid ${border}` }}>
            <div className="flex items-center gap-2"><Users className="w-4 h-4" style={{ color: ORG }} /><h3 style={{ fontSize: 14, fontWeight: 700, color: textC }}>Lead Register</h3></div>
            <button onClick={() => setLeadModal('new')} className="flex items-center gap-1" style={{ padding: '6px 10px', fontSize: 11, fontWeight: 600, background: ORG, border: `1px solid ${ORG}`, color: '#fff', borderRadius: 4, cursor: 'pointer' }}><Plus size={13} /> Add Lead</button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead style={{ background: bg3 }}>
                <tr>
                  <th className="text-left py-2 px-3" style={thStyle}>Business</th>
                  <th className="text-left py-2 px-3 hidden md:table-cell" style={thStyle}>Contact</th>
                  <th className="text-left py-2 px-3 hidden lg:table-cell" style={thStyle}>Type</th>
                  <th className="text-left py-2 px-3 hidden xl:table-cell" style={thStyle}>Next Action</th>
                  <th className="text-left py-2 px-3" style={thStyle}>Status</th>
                  <th className="text-right py-2 px-3" style={thStyle}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {evaluation.leads.length === 0 ? (
                  <tr><td colSpan={6} className="text-center py-6" style={{ color: text3 }}>No leads recorded yet.</td></tr>
                ) : evaluation.leads.map((lead) => (
                  <tr key={lead.id} style={{ borderBottom: `1px solid ${border}` }}>
                    <td className="py-2 px-3">
                      <div style={{ fontWeight: 600, color: textC }}>{lead.businessName}</div>
                      <div style={{ fontSize: 11, color: text2 }} className="md:hidden">{lead.contactPerson || '—'}</div>
                    </td>
                    <td className="py-2 px-3 hidden md:table-cell" style={{ color: text2 }}>
                      <div>{lead.contactPerson || '—'}</div>
                      <div style={{ fontSize: 11, color: text3 }}>{lead.contactInfo || ''}</div>
                    </td>
                    <td className="py-2 px-3 hidden lg:table-cell" style={{ color: text2 }}>{lead.businessType || '—'}</td>
                    <td className="py-2 px-3 hidden xl:table-cell" style={{ color: text2 }}>
                      {lead.nextAction || '—'} {lead.nextActionDate ? `(${toDateInput(lead.nextActionDate)})` : ''}
                    </td>
                    <td className="py-2 px-3"><Badge theme={theme} value={lead.status} meta={LEAD_STATUSES} /></td>
                    <td className="py-2 px-3">
                      <div className="flex items-center justify-end space-x-1">
                        <button onClick={() => setLeadModal(lead)} style={{ padding: 6, borderRadius: 4, background: bg3, border: `1px solid ${border}`, color: textC, cursor: 'pointer', display: 'flex' }}><Pencil size={13} /></button>
                        <button onClick={() => deleteLead(lead)} style={{ padding: 6, borderRadius: 4, background: 'rgba(232,64,64,.1)', border: '1px solid rgba(232,64,64,.3)', color: '#e84040', cursor: 'pointer', display: 'flex' }}><Trash2 size={13} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Sales Pipeline */}
        <div style={panelStyle}>
          <div className="flex items-center justify-between p-4" style={{ borderBottom: `1px solid ${border}` }}>
            <div className="flex items-center gap-2"><TrendingUp className="w-4 h-4" style={{ color: ORG }} /><h3 style={{ fontSize: 14, fontWeight: 700, color: textC }}>Sales Pipeline</h3></div>
            <button onClick={() => setPipelineModal('new')} className="flex items-center gap-1" style={{ padding: '6px 10px', fontSize: 11, fontWeight: 600, background: ORG, border: `1px solid ${ORG}`, color: '#fff', borderRadius: 4, cursor: 'pointer' }}><Plus size={13} /> Add Entry</button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead style={{ background: bg3 }}>
                <tr>
                  <th className="text-left py-2 px-3" style={thStyle}>Business</th>
                  <th className="text-left py-2 px-3 hidden md:table-cell" style={thStyle}>Product</th>
                  <th className="text-left py-2 px-3 hidden lg:table-cell" style={thStyle}>Potential Value</th>
                  <th className="text-left py-2 px-3 hidden xl:table-cell" style={thStyle}>Expected Close</th>
                  <th className="text-left py-2 px-3" style={thStyle}>Stage</th>
                  <th className="text-right py-2 px-3" style={thStyle}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {evaluation.pipeline.length === 0 ? (
                  <tr><td colSpan={6} className="text-center py-6" style={{ color: text3 }}>No pipeline entries yet.</td></tr>
                ) : evaluation.pipeline.map((p) => (
                  <tr key={p.id} style={{ borderBottom: `1px solid ${border}` }}>
                    <td className="py-2 px-3">
                      <div style={{ fontWeight: 600, color: textC }}>{p.businessName}</div>
                      <div style={{ fontSize: 11, color: text2 }} className="md:hidden">{p.productPackage || '—'}</div>
                    </td>
                    <td className="py-2 px-3 hidden md:table-cell" style={{ color: text2 }}>{p.productPackage || '—'}</td>
                    <td className="py-2 px-3 hidden lg:table-cell" style={{ color: text2 }}>{money(p.potentialValue)}</td>
                    <td className="py-2 px-3 hidden xl:table-cell" style={{ color: text2 }}>{toDateInput(p.expectedCloseDate) || '—'}</td>
                    <td className="py-2 px-3"><Badge theme={theme} value={p.stage} meta={PIPELINE_STAGES} /></td>
                    <td className="py-2 px-3">
                      <div className="flex items-center justify-end space-x-1">
                        <button onClick={() => setPipelineModal(p)} style={{ padding: 6, borderRadius: 4, background: bg3, border: `1px solid ${border}`, color: textC, cursor: 'pointer', display: 'flex' }}><Pencil size={13} /></button>
                        <button onClick={() => deletePipeline(p)} style={{ padding: 6, borderRadius: 4, background: 'rgba(232,64,64,.1)', border: '1px solid rgba(232,64,64,.3)', color: '#e84040', cursor: 'pointer', display: 'flex' }}><Trash2 size={13} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Final Evaluation */}
        <div style={panelStyle}>
          <div className="flex items-center justify-between p-4" style={{ borderBottom: `1px solid ${border}` }}>
            <div className="flex items-center gap-2"><Award className="w-4 h-4" style={{ color: ORG }} /><h3 style={{ fontSize: 14, fontWeight: 700, color: textC }}>Final Evaluation</h3></div>
            <span style={{ display: 'inline-flex', alignItems: 'center', padding: '2px 10px', borderRadius: 4, fontSize: 12, fontWeight: 700, background: `${resultMeta.color}22`, color: resultMeta.color }}>
              {evaluation.dashboard.totalScore !== null ? `${evaluation.dashboard.totalScore}/10 · ` : ''}{resultMeta.label}
            </span>
          </div>
          <form onSubmit={saveFinal} className="p-4">
            <p style={{ fontSize: 12, color: text2, marginBottom: 14 }}>Passing score: 7/10 (70%).</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Field theme={theme} label="Product Knowledge (/3)">
                <input type="number" min="0" max="3" value={finalForm.productKnowledgeScore}
                  onChange={(e) => setFinalForm((f) => ({ ...f, productKnowledgeScore: e.target.value }))} style={inputStyle(theme)} />
              </Field>
              <Field theme={theme} label="Lead Gen & Reporting (/3)">
                <input type="number" min="0" max="3" value={finalForm.leadGenScore}
                  onChange={(e) => setFinalForm((f) => ({ ...f, leadGenScore: e.target.value }))} style={inputStyle(theme)} />
              </Field>
              <Field theme={theme} label="Sales Conversion (/4)">
                <input type="number" min="0" max="4" value={finalForm.salesConversionScore}
                  onChange={(e) => setFinalForm((f) => ({ ...f, salesConversionScore: e.target.value }))} style={inputStyle(theme)} />
              </Field>
            </div>
            <Field theme={theme} label="Evaluation Date">
              <input type="date" value={finalForm.evaluationDate} onChange={(e) => setFinalForm((f) => ({ ...f, evaluationDate: e.target.value }))} style={{ ...inputStyle(theme), maxWidth: 220 }} />
            </Field>
            <Field theme={theme} label="Evidence / Comments">
              <textarea rows={3} value={finalForm.evaluationComments} onChange={(e) => setFinalForm((f) => ({ ...f, evaluationComments: e.target.value }))} style={{ ...inputStyle(theme), resize: 'vertical' }} />
            </Field>
            <Field theme={theme} label="Supervisor's Recommendation">
              <textarea rows={2} value={finalForm.supervisorRecommendation} onChange={(e) => setFinalForm((f) => ({ ...f, supervisorRecommendation: e.target.value }))} style={{ ...inputStyle(theme), resize: 'vertical' }} />
            </Field>
            <div className="flex justify-end">
              <button type="submit" disabled={savingFinal}
                className="flex items-center gap-2"
                style={{ padding: '8px 16px', fontSize: 12, fontWeight: 600, background: ORG, border: `1px solid ${ORG}`, color: '#fff', borderRadius: 4, cursor: savingFinal ? 'not-allowed' : 'pointer', opacity: savingFinal ? 0.7 : 1 }}>
                {savingFinal ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />} Save Evaluation
              </button>
            </div>
          </form>
        </div>
      </div>

      <AnimatePresence>
        {showEditDetails && <EditDetailsModal theme={theme} evaluation={evaluation} onClose={() => setShowEditDetails(false)} onSave={saveDetails} />}
        {dailyModal && <DailyActivityModal theme={theme} initial={dailyModal === 'new' ? null : dailyModal} onClose={() => setDailyModal(null)} onSave={saveDaily} />}
        {leadModal && <LeadModal theme={theme} initial={leadModal === 'new' ? null : leadModal} onClose={() => setLeadModal(null)} onSave={saveLead} />}
        {pipelineModal && <PipelineModal theme={theme} initial={pipelineModal === 'new' ? null : pipelineModal} onClose={() => setPipelineModal(null)} onSave={savePipeline} />}
      </AnimatePresence>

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
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
