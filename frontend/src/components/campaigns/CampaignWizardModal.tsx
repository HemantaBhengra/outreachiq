import { zodResolver } from '@hookform/resolvers/zod';
import { Check, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useCreateCampaign, useUpdateCampaign } from '../../hooks/useCampaigns';
import { useCreateLead, useLeads } from '../../hooks/useLeads';
import { useToast } from '../../hooks/useToast';
import type { CampaignRecord } from '../../types/campaign';
import type { CampaignStatus } from '../../types/dashboard';
import { Button } from '../common/Button';
import { Input } from '../common/Input';
import { Modal } from '../common/Modal';

const campaignSchema = z.object({
  name: z.string().min(2, 'Campaign name must be at least 2 characters.'),
  subject: z.string().min(2, 'Email subject is required.'),
  body: z.string().min(10, 'Email body must be at least 10 characters.'),
  status: z.enum(['draft', 'active', 'paused', 'completed']),
});

type CampaignFormValues = z.infer<typeof campaignSchema>;

const STEPS = [
  'Details',
  'Content',
  'Recipients',
  'Review',
] as const;

interface CampaignWizardModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingCampaign?: CampaignRecord | null;
}

export function CampaignWizardModal({
  isOpen,
  onClose,
  editingCampaign = null,
}: CampaignWizardModalProps) {
  const isEditing = Boolean(editingCampaign);
  const [step, setStep] = useState(0);
  const [leadSearch, setLeadSearch] = useState('');
  const [selectedLeadIds, setSelectedLeadIds] = useState<string[]>([]);
  const [quickName, setQuickName] = useState('');
  const [quickEmail, setQuickEmail] = useState('');
  const [quickCompany, setQuickCompany] = useState('');
  const [quickConsent, setQuickConsent] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const { data: leadsData } = useLeads();
  const createLead = useCreateLead();
  const createCampaign = useCreateCampaign();
  const updateCampaign = useUpdateCampaign();
  const { showToast } = useToast();

  const {
    register,
    handleSubmit,
    trigger,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<CampaignFormValues>({
    resolver: zodResolver(campaignSchema),
    defaultValues: {
      name: '',
      subject: '',
      body: '',
      status: 'active',
    },
  });

  useEffect(() => {
    if (!isOpen) return;
    setStep(0);
    setSubmitError(null);
    setLeadSearch('');

    if (editingCampaign) {
      reset({
        name: editingCampaign.name,
        subject: editingCampaign.subject,
        body: editingCampaign.body,
        status: editingCampaign.status === 'active' ? 'active' : 'draft',
      });
      const assigned = (leadsData?.leads ?? [])
        .filter((l) => l.campaignId === editingCampaign.id)
        .map((l) => l.id);
      setSelectedLeadIds(assigned);
    } else {
      reset({
        name: '',
        subject: '',
        body: '',
        status: 'active',
      });
      setSelectedLeadIds([]);
    }
  }, [isOpen, editingCampaign, reset, leadsData?.leads]);

  const values = watch();

  const filteredLeads = useMemo(() => {
    const leads = leadsData?.leads ?? [];
    const q = leadSearch.trim().toLowerCase();
    const eligible = leads.filter((lead) => Boolean(lead.consentAt && lead.consentSource));
    if (!q) return eligible;
    return eligible.filter(
      (l) =>
        l.name.toLowerCase().includes(q) ||
        l.email.toLowerCase().includes(q) ||
        l.company.toLowerCase().includes(q)
    );
  }, [leadsData?.leads, leadSearch]);

  function toggleLead(id: string) {
    setSelectedLeadIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function insertVariable(token: string) {
    const current = values.body || '';
    setValue('body', current ? `${current} ${token}` : token, {
      shouldValidate: true,
    });
  }

  async function handleQuickAddLead() {
    if (!quickName.trim() || !quickEmail.trim() || !quickCompany.trim()) return;
    try {
      const created = await createLead.mutateAsync({
        name: quickName.trim(),
        email: quickEmail.trim(),
        company: quickCompany.trim(),
        ...(quickConsent
          ? { consentAt: new Date().toISOString(), consentSource: 'Recorded by user in OutreachIQ' }
          : {}),
      });
      if (quickConsent) setSelectedLeadIds((prev) => [...prev, created.id]);
      setQuickName('');
      setQuickEmail('');
      setQuickCompany('');
      setQuickConsent(false);
      showToast(quickConsent ? 'Recipient added and eligible for campaigns.' : 'Recipient added. Record consent before selecting them for a campaign.');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Could not add recipient.',
        'error'
      );
    }
  }

  async function handleNext() {
    if (step === 0) {
      const valid = await trigger(['name', 'status']);
      if (!valid) return;
    } else if (step === 1) {
      const valid = await trigger(['subject', 'body']);
      if (!valid) return;
    }
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  }

  async function onSubmit(formValues: CampaignFormValues) {
    setSubmitError(null);
    try {
      if (editingCampaign) {
        await updateCampaign.mutateAsync({
          id: editingCampaign.id,
          dto: {
            name: formValues.name,
            subject: formValues.subject,
            body: formValues.body,
            leadIds: selectedLeadIds,
          },
        });
        showToast('Campaign updated.');
      } else {
        await createCampaign.mutateAsync({
          name: formValues.name,
          subject: formValues.subject,
          body: formValues.body,
          status: formValues.status as CampaignStatus,
          leadIds: selectedLeadIds,
        });
        showToast(
          formValues.status === 'active'
            ? 'Campaign created and queued.'
            : 'Campaign saved as draft.'
        );
      }
      onClose();
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Failed to save campaign.'
      );
    }
  }

  const isSaving = createCampaign.isPending || updateCampaign.isPending;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Edit campaign' : 'Create campaign'}
      maxWidthClass="max-w-2xl"
      footer={
        <div className="flex w-full items-center justify-between">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => (step === 0 ? onClose() : setStep((s) => s - 1))}
            disabled={isSaving}
            leftIcon={step > 0 ? <ChevronLeft className="h-3.5 w-3.5" /> : undefined}
          >
            {step === 0 ? 'Cancel' : 'Back'}
          </Button>

          {step < STEPS.length - 1 ? (
            <Button
              size="sm"
              onClick={() => void handleNext()}
              className="gap-1.5"
            >
              Continue
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          ) : (
            <Button
              size="sm"
              isLoading={isSaving}
              onClick={() => void handleSubmit(onSubmit)()}
            >
              {isEditing
                ? 'Save changes'
                : values.status === 'active'
                  ? 'Start campaign'
                  : 'Save draft'}
            </Button>
          )}
        </div>
      }
    >
      {/* Step indicator */}
      <div className="mb-5 grid grid-cols-4 gap-2 border-b border-[#E5E7EB] pb-3.5">
        {STEPS.map((label, idx) => {
          const isCurrent = idx === step;
          const isDone = idx < step;
          return (
            <button
              key={label}
              type="button"
              onClick={() => {
                if (idx < step) setStep(idx);
              }}
              className={`flex items-center gap-2 text-left text-xs font-medium transition-colors ${
                isCurrent
                  ? 'text-[#111827]'
                  : isDone
                    ? 'text-[#635BFF] cursor-pointer'
                    : 'text-[#64748B] cursor-default'
              }`}
            >
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold tabular-nums ${
                  isCurrent
                    ? 'bg-[#635BFF] text-white'
                    : isDone
                      ? 'bg-[#635BFF]/10 text-[#635BFF]'
                      : 'bg-[#F1F5F9] text-[#64748B]'
                }`}
              >
                {isDone ? <Check className="h-3 w-3" /> : idx + 1}
              </span>
              <span className="truncate">{label}</span>
            </button>
          );
        })}
      </div>

      {submitError ? (
        <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-[#DC2626]">
          {submitError}
        </div>
      ) : null}

      {/* Step 1: Details */}
      {step === 0 ? (
        <div className="space-y-4">
          <Input
            label="Campaign name"
            placeholder="Q1 Developer Outreach"
            error={errors.name?.message}
            {...register('name')}
          />

          {!isEditing ? <div>
            <label className="mb-1.5 block text-xs font-medium text-[#111827]">
              Initial state
            </label>
            <div className="grid grid-cols-2 gap-2 rounded-lg bg-[#F1F5F9] p-1">
              {(
                [
                  { value: 'active', label: 'Start immediately' },
                  { value: 'draft', label: 'Save as draft' },
                ] as const
              ).map((option) => {
                const selected = values.status === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() =>
                      setValue('status', option.value, { shouldValidate: true })
                    }
                    className={`rounded-md py-1.5 text-xs font-medium transition-colors ${
                      selected
                        ? 'bg-white text-[#111827] shadow-xs'
                        : 'text-[#64748B] hover:text-[#111827]'
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div> : null}
        </div>
      ) : null}

      {/* Step 2: Content */}
      {step === 1 ? (
        <div className="space-y-4">
          <Input
            label="Email subject"
            placeholder="Quick question about {{company}}'s email pipeline"
            error={errors.subject?.message}
            {...register('subject')}
          />

          <div>
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="campaign-body"
                className="text-xs font-medium text-[#111827]"
              >
                Email body
              </label>
              <div className="flex items-center gap-1.5">
                {['{{name}}', '{{company}}', '{{email}}'].map((token) => (
                  <button
                    key={token}
                    type="button"
                    onClick={() => insertVariable(token)}
                    className="rounded border border-[#E5E7EB] bg-[#F8FAFC] px-1.5 py-0.5 text-[11px] font-medium text-[#64748B] transition-colors hover:border-[#635BFF] hover:text-[#635BFF]"
                  >
                    {token}
                  </button>
                ))}
              </div>
            </div>
            <textarea
              id="campaign-body"
              rows={7}
              placeholder="Write your email message..."
              {...register('body')}
              className={`block w-full rounded-lg border bg-white p-3 text-sm text-[#111827] placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                errors.body
                  ? 'border-[#DC2626] focus:border-[#DC2626] focus:ring-[#DC2626]/15'
                  : 'border-[#E5E7EB] focus:border-[#635BFF] focus:ring-[#635BFF]/15'
              }`}
            />
            {errors.body ? (
              <p className="mt-1 text-xs text-[#DC2626]">
                {errors.body.message}
              </p>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* Step 3: Recipients */}
      {step === 2 ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Input
              placeholder="Search contacts by name, email, or company..."
              value={leadSearch}
              onChange={(e) => setLeadSearch(e.target.value)}
            />
          </div>

          <div className="max-h-48 overflow-y-auto rounded-lg border border-[#E5E7EB] divide-y divide-[#E5E7EB]">
            {filteredLeads.length === 0 ? (
              <p className="px-4 py-6 text-center text-xs text-[#64748B]">
                No matching contacts found.
              </p>
            ) : (
              filteredLeads.map((lead) => {
                const checked = selectedLeadIds.includes(lead.id);
                return (
                  <label
                    key={lead.id}
                    className="flex cursor-pointer items-center justify-between gap-3 px-3.5 py-2.5 text-xs hover:bg-[#F8FAFC]"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleLead(lead.id)}
                        className="h-3.5 w-3.5 rounded border-[#E5E7EB] text-[#635BFF] focus:ring-[#635BFF]"
                      />
                      <div className="min-w-0">
                        <p className="truncate font-medium text-[#111827]">
                          {lead.name}{' '}
                          <span className="font-normal text-[#64748B]">
                            &lt;{lead.email}&gt;
                          </span>
                        </p>
                        <p className="truncate text-[11px] text-[#64748B]">
                          {lead.company}
                        </p>
                      </div>
                    </div>
                  </label>
                );
              })
            )}
          </div>

          <div className="rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] p-3">
            <p className="mb-2 text-xs font-medium text-[#111827]">
              Add recipient inline
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <input
                type="text"
                placeholder="Name"
                value={quickName}
                onChange={(e) => setQuickName(e.target.value)}
                className="h-8 rounded-md border border-[#E5E7EB] bg-white px-2.5 text-xs text-[#111827] focus:border-[#635BFF] focus:outline-none"
              />
              <label className="col-span-full flex items-start gap-2 text-xs text-[#64748B]">
                <input
                  type="checkbox"
                  checked={quickConsent}
                  onChange={(event) => setQuickConsent(event.target.checked)}
                  className="mt-0.5 h-3.5 w-3.5 rounded border-[#E5E7EB] text-[#635BFF] focus:ring-[#635BFF]"
                />
                <span>I have recorded this recipient’s consent to receive email. Consent is required for campaign sending.</span>
              </label>
              <input
                type="email"
                placeholder="Email"
                value={quickEmail}
                onChange={(e) => setQuickEmail(e.target.value)}
                className="h-8 rounded-md border border-[#E5E7EB] bg-white px-2.5 text-xs text-[#111827] focus:border-[#635BFF] focus:outline-none"
              />
              <div className="flex gap-1.5">
                <input
                  type="text"
                  placeholder="Company"
                  value={quickCompany}
                  onChange={(e) => setQuickCompany(e.target.value)}
                  className="h-8 w-full rounded-md border border-[#E5E7EB] bg-white px-2.5 text-xs text-[#111827] focus:border-[#635BFF] focus:outline-none"
                />
                <Button
                  size="sm"
                  variant="secondary"
                  isLoading={createLead.isPending}
                  onClick={() => void handleQuickAddLead()}
                  leftIcon={<Plus className="h-3.5 w-3.5" />}
                >
                  Add
                </Button>
              </div>
            </div>
          </div>

          <p className="text-xs tabular-nums text-[#64748B]">
            {selectedLeadIds.length} recipient
            {selectedLeadIds.length === 1 ? '' : 's'} selected
          </p>
          <p className="text-xs text-[#64748B]">Only recipients with recorded consent appear here. Add consent details when creating a lead.</p>
        </div>
      ) : null}

      {/* Step 4: Review */}
      {step === 3 ? (
        <div className="space-y-4">
          <div className="rounded-lg border border-[#E5E7EB] divide-y divide-[#E5E7EB]">
            <div className="flex items-center justify-between px-4 py-2.5 text-xs">
              <span className="text-[#64748B]">Campaign name</span>
              <span className="font-medium text-[#111827]">{values.name}</span>
            </div>
            <div className="flex items-center justify-between px-4 py-2.5 text-xs">
              <span className="text-[#64748B]">Launch mode</span>
              <span className="font-medium capitalize text-[#111827]">
                {values.status}
              </span>
            </div>
            <div className="flex items-center justify-between px-4 py-2.5 text-xs">
              <span className="text-[#64748B]">Recipients</span>
              <span className="font-medium tabular-nums text-[#111827]">
                {selectedLeadIds.length} selected
              </span>
            </div>
            <div className="px-4 py-3 text-xs">
              <p className="text-[#64748B]">Subject</p>
              <p className="mt-1 font-medium text-[#111827]">
                {values.subject}
              </p>
            </div>
            <div className="px-4 py-3 text-xs">
              <p className="text-[#64748B]">Message preview</p>
              <pre className="mt-1.5 whitespace-pre-wrap font-sans text-xs leading-relaxed text-[#111827]">
                {values.body}
              </pre>
            </div>
          </div>
        </div>
      ) : null}
    </Modal>
  );
}
