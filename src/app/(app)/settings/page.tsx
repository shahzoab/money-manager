import { parsePeriodParams } from "@/lib/periods";
import { getCategories } from "@/actions/categories";
import { getSession } from "@/lib/auth-server";
import { getSettings, getTags } from "@/actions/recurring";
import { pageTitleClass, pageSubtitleClass } from "@/lib/form-field-styles";
import { SettingsPanel } from "@/components/settings/settings-panel";

export default async function SettingsPage() {
  const session = await getSession();
  const [settings, tags, categories] = await Promise.all([
    getSettings(),
    getTags(),
    getCategories(),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className={pageTitleClass}>Settings</h1>
        <p className={pageSubtitleClass}>
          Customize your experience
        </p>
      </div>
      <SettingsPanel
        picker={parsePeriodParams({}, settings).picker}
        user={session!.user}
        settings={settings}
        tags={tags}
        categories={categories}
      />
    </div>
  );
}
