// Settings (route /admin/system). No settings screen or backend API exists yet.
function System() {
  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-4xl font-medium text-ink">Settings</h1>
        <p className="mt-2 text-sm text-muted-strong">System settings for the hospital.</p>
      </header>

      <section className="rounded-2xl border border-line bg-white px-6 py-14 text-center">
        <p className="text-sm font-semibold text-ink">Not yet implemented</p>
        <p className="mt-1 text-sm text-muted-strong">
          There are no settings to manage yet. They will appear here once the backend supports them.
        </p>
      </section>
    </div>
  );
}

export default System;
