import { requireAdmin } from '@/lib/auth';
import { FormGuard } from '@/components/admin/FormGuard';
import { SETTING_DEFS, getSettings } from '@/lib/settings';
import { ImageField } from '@/components/ImageField';
import { saveSettingsAction } from '../actions';
import { AdminShell, Card, Field, Notice, PageHeader, StickyBar, btnPrimary, inputCls } from '../_components/ui';

export const dynamic = 'force-dynamic';

export default async function AdminSettings({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string }>;
}) {
  await requireAdmin();
  const sp = await searchParams;
  const values = await getSettings();
  const groups = [...new Set(SETTING_DEFS.map((d) => d.group))];

  return (
    <AdminShell active="settings">
      <PageHeader title="Site settings" subtitle="Texts, links and options used across the whole site." />
      {sp.saved && <Notice>Settings saved. The live site is updated.</Notice>}
      <form action={saveSettingsAction} className="space-y-5">
        <FormGuard />
        {groups.map((g) => (
          <Card key={g} title={g}>
            <div className="grid gap-4 text-sm md:grid-cols-2">
              {SETTING_DEFS.filter((d) => d.group === g).map((d) => (
                <Field key={d.key} label={d.label} help={d.help} full={d.type === 'textarea'}>
                  {d.type === 'textarea' ? (
                    <textarea name={d.key} rows={3} defaultValue={values[d.key]} className={inputCls} />
                  ) : d.type === 'image' ? (
                    <ImageField name={d.key} defaultValue={values[d.key]} />
                  ) : (
                    <input name={d.key} defaultValue={values[d.key]} className={inputCls} />
                  )}
                </Field>
              ))}
            </div>
          </Card>
        ))}
        <StickyBar>
          <button type="submit" className={btnPrimary}>Save settings</button>
        </StickyBar>
      </form>
    </AdminShell>
  );
}
