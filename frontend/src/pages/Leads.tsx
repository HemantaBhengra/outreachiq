import { Search, Trash2, UserPlus, Upload } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Button } from '../components/common/Button';
import { Card } from '../components/common/Card';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { DataTable } from '../components/common/DataTable';
import type { DataTableColumn } from '../components/common/DataTable';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorState } from '../components/common/ErrorState';
import { Input } from '../components/common/Input';
import { Modal } from '../components/common/Modal';
import { StatusBadge } from '../components/common/StatusBadge';
import { useCreateLead, useDeleteLead, useLeads, useUpdateLead } from '../hooks/useLeads';
import { useToast } from '../hooks/useToast';
import { leadService } from '../services/leadService';
import type { LeadRecord } from '../types/lead';
import { formatRelativeDate } from '../utils/formatters';

interface LeadForm {
  name: string;
  email: string;
  company: string;
  consent: boolean;
}

const emptyForm: LeadForm = { name: '', email: '', company: '', consent: false };

export function Leads() {
  const { data, isLoading, isError, error, refetch } = useLeads();
  const createLead = useCreateLead();
  const updateLead = useUpdateLead();
  const deleteLead = useDeleteLead();
  const { showToast } = useToast();
  const fileInput = useRef<HTMLInputElement>(null);
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<LeadRecord | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [deleting, setDeleting] = useState<LeadRecord | null>(null);
  const [form, setForm] = useState<LeadForm>(emptyForm);
  const [formError, setFormError] = useState('');

  const leads = useMemo(() => {
    const query = search.trim().toLowerCase();
    return (data?.leads ?? []).filter((lead) =>
      !query || [lead.name, lead.email, lead.company].some((value) => value.toLowerCase().includes(query))
    );
  }, [data?.leads, search]);

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setFormError('');
    setFormOpen(true);
  }

  function openEdit(lead: LeadRecord) {
    setEditing(lead);
    setForm({ name: lead.name, email: lead.email, company: lead.company, consent: Boolean(lead.consentAt && lead.consentSource) });
    setFormError('');
    setFormOpen(true);
  }

  async function saveLead(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError('');
    try {
      const consent = form.consent
        ? { consentAt: editing?.consentAt ?? new Date().toISOString(), consentSource: editing?.consentSource ?? 'Recorded by user in OutreachIQ' }
        : { consentAt: null, consentSource: null };
      const fields = { name: form.name.trim(), email: form.email.trim(), company: form.company.trim(), ...consent };
      if (editing) {
        await updateLead.mutateAsync({ id: editing.id, dto: fields });
        showToast('Lead updated.');
      } else {
        await createLead.mutateAsync(fields);
        showToast('Lead added.');
      }
      setEditing(null);
      setFormOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not save lead.');
    }
  }

  async function importFile(file?: File) {
    if (!file) return;
    try {
      const csv = await file.text();
      const result = await leadService.importCsv(csv);
      showToast(`Imported ${result.imported}; skipped ${result.skippedDuplicates} duplicates; ${result.invalidRows.length} invalid rows.`);
      if (result.invalidRows.length) {
        showToast(`First invalid row ${result.invalidRows[0].row}: ${result.invalidRows[0].reason}`, 'error');
      }
      await refetch();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not import CSV.', 'error');
    } finally {
      if (fileInput.current) fileInput.current.value = '';
    }
  }

  async function confirmDelete() {
    if (!deleting) return;
    try {
      await deleteLead.mutateAsync(deleting.id);
      showToast('Lead deleted.');
      setDeleting(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not delete lead.', 'error');
    }
  }

  const columns: DataTableColumn<LeadRecord>[] = [
    { key: 'lead', header: 'Lead', render: (lead) => <div><button type="button" onClick={() => openEdit(lead)} className="font-medium text-[#111827] hover:text-[#635BFF]">{lead.name}</button><p className="text-xs text-[#64748B]">{lead.email}</p></div> },
    { key: 'company', header: 'Company', render: (lead) => <span className="text-sm text-[#334155]">{lead.company}</span> },
    { key: 'consent', header: 'Email consent', render: (lead) => lead.consentAt && lead.consentSource ? <StatusBadge status="sent" label="Recorded" /> : <StatusBadge status="pending" label="Not recorded" /> },
    { key: 'campaign', header: 'Campaign', render: (lead) => <span className="text-xs text-[#64748B]">{lead.campaignId ? 'Assigned' : 'Unassigned'}</span> },
    { key: 'created', header: 'Added', align: 'right', render: (lead) => <span className="text-xs text-[#64748B]">{formatRelativeDate(lead.createdAt)}</span> },
    { key: 'actions', header: '', align: 'right', render: (lead) => <button type="button" onClick={() => setDeleting(lead)} className="rounded-md p-1.5 text-[#64748B] hover:bg-red-50 hover:text-[#DC2626]" aria-label={`Delete ${lead.name}`}><Trash2 className="h-3.5 w-3.5" /></button> },
  ];

  return <div className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div><h1 className="text-xl font-semibold tracking-[-0.02em] text-[#111827]">Leads</h1><p className="mt-1 text-xs text-[#64748B]">Manage contacts and record permission before adding them to campaigns.</p></div>
      <div className="flex gap-2">
        <input ref={fileInput} type="file" accept=".csv,text/csv" className="hidden" onChange={(event) => void importFile(event.target.files?.[0])} />
        <Button variant="secondary" size="sm" leftIcon={<Upload className="h-3.5 w-3.5" />} onClick={() => fileInput.current?.click()}>Import CSV</Button>
        <Button size="sm" leftIcon={<UserPlus className="h-3.5 w-3.5" />} onClick={openCreate}>Add lead</Button>
      </div>
    </div>
    <Card>
      <div className="relative border-b border-[#E5E7EB] px-5 py-3"><Search className="pointer-events-none absolute top-1/2 left-7 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search leads..." className="h-8 w-full rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] pr-2.5 pl-8 text-xs focus:border-[#635BFF] focus:outline-none sm:w-72" /></div>
      {isLoading ? <div className="p-5 text-sm text-[#64748B]">Loading leads…</div> : isError ? <div className="p-5"><ErrorState message={error instanceof Error ? error.message : 'Could not load leads.'} onRetry={() => void refetch()} /></div> : leads.length ? <DataTable columns={columns} data={leads} getRowKey={(lead) => lead.id} minWidthClass="min-w-[700px]" /> : <div className="p-5"><EmptyState icon={UserPlus} title={search ? 'No matching leads' : 'Add your first lead'} description={search ? 'Try a different search.' : 'Add contacts or import a CSV, then record their consent before campaign sending.'} action={!search ? <Button size="sm" onClick={openCreate}>Add lead</Button> : undefined} /></div>}
    </Card>

    <Modal isOpen={formOpen} onClose={() => { setFormOpen(false); setEditing(null); setForm(emptyForm); }} title={editing ? 'Edit lead' : 'Add lead'} footer={null}>
      <form onSubmit={(event) => void saveLead(event)} className="space-y-4">
        {formError ? <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-[#DC2626]">{formError}</p> : null}
        <Input label="Name" required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
        <Input label="Email" type="email" required value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
        <Input label="Company" required value={form.company} onChange={(event) => setForm({ ...form, company: event.target.value })} />
        <label className="flex items-start gap-2 text-xs text-[#475569]"><input type="checkbox" checked={form.consent} onChange={(event) => setForm({ ...form, consent: event.target.checked })} className="mt-0.5 h-3.5 w-3.5 rounded border-[#E5E7EB] text-[#635BFF] focus:ring-[#635BFF]" /><span>I have recorded this recipient’s consent to receive email. The app will store the time and that it was recorded here.</span></label>
        <div className="flex justify-end gap-2 border-t border-[#E5E7EB] pt-3"><Button type="button" size="sm" variant="secondary" onClick={() => { setFormOpen(false); setEditing(null); setForm(emptyForm); }}>Cancel</Button><Button type="submit" size="sm" isLoading={createLead.isPending || updateLead.isPending}>{editing ? 'Save changes' : 'Add lead'}</Button></div>
        <p className="text-[11px] text-[#64748B]">CSV imports do not include consent; imported leads must have consent recorded individually before campaign selection.</p>
      </form>
    </Modal>
    <ConfirmDialog isOpen={Boolean(deleting)} onClose={() => setDeleting(null)} onConfirm={confirmDelete} title="Delete lead?" message={`“${deleting?.name ?? ''}” will be removed from your leads.`} confirmLabel="Delete lead" isLoading={deleteLead.isPending} />
  </div>;
}
