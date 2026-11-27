'use client';

import EditorForm from '@/components/forms/EditorForms';
import ListField from '@/components/forms/ListFields';
import { SwitchField, TextField } from '@/components/forms/Fields';
import type { Locale } from '@/lib/locale';
import { NAV_LOCATIONS, type NavLink, type NavTopLink, type NavValues } from '@/lib/navigation';
import { saveNavigationAction } from './action';

const emptyLink: NavLink = { label: '', url: '', newTab: false, visible: true };
const emptyTop: NavTopLink = { ...emptyLink, children: [] };

// the fields every link has
function LinkFields({ field, item }: { field: (key: string) => string; item: NavLink }) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          name={field('label')}
          label="Label"
          required
          maxLength={120}
          defaultValue={item.label}
        />
        <TextField
          name={field('url')}
          label="Address"
          required
          placeholder="/about or https://…"
          defaultValue={item.url}
        />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <SwitchField
          name={field('visible')}
          label="Show"
          hint="Off hides it without deleting."
          defaultChecked={item.visible}
        />
        <SwitchField name={field('newTab')} label="Open in new tab" defaultChecked={item.newTab} />
      </div>
    </>
  );
}

type Props = {
  locale: Locale;
  languageSlot: React.ReactNode;
  values: NavValues;
  lastEdited: { name: string; at: string } | null;
};

export default function NavForm({ locale, languageSlot, values, lastEdited }: Props) {
  return (
    <EditorForm
      direct
      status="published"
      action={saveNavigationAction}
      languageSlot={languageSlot}
      lastEdited={lastEdited}
      tabs={NAV_LOCATIONS.map((loc, index) => ({
        key: loc.key,
        label: loc.label,
        names: [loc.key],
        content: (
          <>
            {index === 0 && <input type="hidden" name="locale" value={locale} />}
            <ListField<NavTopLink>
              name={loc.key}
              label={loc.label}
              hint="Drag to change the order."
              itemLabel="Link"
              addLabel="Add link"
              emptyItem={emptyTop}
              defaultValue={values[loc.key]}
              max={loc.dropdowns ? 10 : 20}
            >
              {({ field, item }) => (
                <>
                  <LinkFields field={field} item={item} />
                  {loc.dropdowns && (
                    <div className="rounded-xl bg-slate-50 p-4">
                      <ListField<NavLink>
                        name={field('children')}
                        label="Sub-links"
                        hint="Add sub-links to make this item a dropdown."
                        itemLabel="Sub-link"
                        addLabel="Add sub-link"
                        emptyItem={emptyLink}
                        defaultValue={item.children}
                        max={15}
                      >
                        {({ field: sub, item: child }) => <LinkFields field={sub} item={child} />}
                      </ListField>
                    </div>
                  )}
                </>
              )}
            </ListField>
          </>
        ),
      }))}
    />
  );
}
