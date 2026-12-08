<x-admin-layout title="Access restricted">
    <main class="mx-auto max-w-5xl px-6 py-12 md:px-12">
        <h1 class="text-3xl font-semibold tracking-tight">This page is for Shelfie admins.</h1>
        <p class="mt-3 text-stone-700">Log out to sign in with an admin account.</p>

        @auth
            <form method="POST" action="{{ route('admin.logout') }}" class="mt-6">
                @csrf
                <button type="submit" class="min-h-11 cursor-pointer rounded-md border border-brand px-4 py-2 font-semibold text-brand hover:bg-brand/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
                    Log out
                </button>
            </form>
        @endauth
    </main>
</x-admin-layout>
