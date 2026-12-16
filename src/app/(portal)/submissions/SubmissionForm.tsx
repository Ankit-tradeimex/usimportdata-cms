'use client';

import Form from '@/components/forms/Form';
import { SelectField, TextAreaField } from '@/components/forms/Fields';
import { updateSubmissionAction } from './action';

const STATUS_OPTIONS = [
  { value: 'new', label: 'New' },
  { value: 'contacted', label: 'Contacted' },
  { value: 'closed', label: 'Closed' },
];

type Props = { id: number; status: string; notes: string };

export default function SubmissionForm({ id, status, notes }: Props) {
  return (
    <Form action={updateSubmissionAction} submitLabel="Save">
      <input type="hidden" name="id" value={id} />
      <SelectField
        name="status"
        label="Status"
        options={STATUS_OPTIONS}
        defaultValue={status}
        required
      />
      <TextAreaField
        name="notes"
        label="Internal notes"
        hint="Only the CMS team can see these."
        defaultValue={notes}
        maxLength={5000}
        rows={5}
      />
    </Form>
  );
}
