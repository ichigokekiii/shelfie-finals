<x-admin-layout title="Dashboard">
    <main class="mx-auto max-w-5xl px-6 py-12 md:px-12">
        <header class="flex flex-wrap items-start justify-between gap-4 border-b border-stone-300 pb-6">
            <div>
                <h1 class="text-3xl font-semibold tracking-tight">Shelfie Admin</h1>
                <p class="mt-2 text-stone-700">Signed in as {{ auth()->user()->name }}</p>
            </div>

            <form method="POST" action="{{ route('admin.logout') }}">
                @csrf
                <button type="submit" class="min-h-11 cursor-pointer rounded-md border border-brand px-4 py-2 font-semibold text-brand hover:bg-brand/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
                    Log out
                </button>
            </form>
        </header>

        <p class="mt-8 text-stone-700">Categories, listings and users will appear here.</p>
    </main>
</x-admin-layout>
