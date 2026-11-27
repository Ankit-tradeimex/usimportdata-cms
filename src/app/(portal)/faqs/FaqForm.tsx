'use client';

import EditorForm from '@/components/forms/EditorForms';
import ListField from '@/components/forms/ListFields';
import RichTextField from '@/components/forms/RichTextField';
import { SwitchField, TextField } from '@/components/forms/Fields';
import { FAQ_GROUPS, type FaqItem, type FaqValues } from '@/lib/faq';
import type { Locale } from '@/lib/locale';
import { saveFaqsAction } from './action';

const empty: FaqItem = { id: '', question: '', answer: '', published: true };

type Props = {
  locale: Locale;
  languageSlot: React.ReactNode;
  values: FaqValues;
  lastEdited: { name: string; at: string } | null;
};

export default function FaqForm({ locale, languageSlot, values, lastEdited }: Props) {
  return (
    <EditorForm
      direct
      status="published"
      action={saveFaqsAction}
      languageSlot={languageSlot}
      lastEdited={lastEdited}
      tabs={FAQ_GROUPS.map((group, index) => ({
        key: group.key,
        label: `${group.label} (${values[group.key].length})`,
        names: [group.key],
        content: (
          <>
            {index === 0 && <input type="hidden" name="locale" value={locale} />}
            <ListField<FaqItem>
              name={group.key}
              label={group.label}
              hint="Drag to change the order. A removed question goes to the Trash."
              itemLabel="Question"
              addLabel="Add question"
              emptyItem={empty}
              defaultValue={values[group.key]}
              max={30}
            >
              {({ field, item }) => (
                <>
                  <input type="hidden" name={field('id')} value={item.id} />
                  <TextField
                    name={field('question')}
                    label="Question"
                    required
                    maxLength={255}
                    defaultValue={item.question}
                  />
                  <RichTextField
                    name={field('answer')}
                    label="Answer"
                    required
                    defaultValue={item.answer}
                  />
                  <SwitchField
                    name={field('published')}
                    label="Published"
                    hint="Off hides it on the website."
                    defaultChecked={item.published}
                  />
                </>
              )}
            </ListField>
          </>
        ),
      }))}
    />
  );
}
