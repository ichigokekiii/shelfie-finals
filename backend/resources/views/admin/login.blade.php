<x-admin-layout title="Log in">
    <main class="mx-auto grid min-h-dvh max-w-5xl content-center gap-10 px-6 py-12 md:grid-cols-[1fr_1.2fr] md:items-center md:gap-16 md:px-12">
        <div class="flex flex-wrap items-end gap-x-4 gap-y-3 md:flex-col md:items-start md:gap-5">
            <p class="sr-only">Shelfie</p>
            <div aria-hidden="true" class="flex text-4xl leading-[0.82] font-black tracking-[-0.04em] md:flex-col md:text-8xl">
                <span>SHE</span><span>LF</span><span>IE</span>
            </div>
            <p class="rounded-full border border-brand px-3 py-1 text-sm leading-none font-semibold text-brand">Admin</p>
        </div>

        <section aria-labelledby="login-heading">
            <h1 id="login-heading" class="mb-7 border-b border-stone-300 pb-4 text-2xl font-semibold tracking-tight">Log in</h1>

            <form method="POST" action="{{ route('admin.login.store') }}" class="space-y-5">
                @csrf

                <div>
                    <label for="email" class="mb-2 block text-sm font-semibold">Email</label>
                    <input id="email" name="email" type="email" value="{{ old('email') }}" autocomplete="username" required
                        @error('email') aria-invalid="true" aria-describedby="email-error" @enderror
                        class="w-full rounded-md border border-stone-500 bg-white px-3 py-3 caret-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand aria-invalid:border-red-700">
                    @error('email')
                        <p id="email-error" class="mt-2 text-sm text-red-800">{{ $message }}</p>
                    @enderror
                </div>

                <div>
                    <label for="password" class="mb-2 block text-sm font-semibold">Password</label>
                    <input id="password" name="password" type="password" autocomplete="current-password" required
                        @error('password') aria-invalid="true" aria-describedby="password-error" @enderror
                        class="w-full rounded-md border border-stone-500 bg-white px-3 py-3 caret-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand aria-invalid:border-red-700">
                    @error('password')
                        <p id="password-error" class="mt-2 text-sm text-red-800">{{ $message }}</p>
                    @enderror
                </div>

                <button type="submit" class="w-full cursor-pointer rounded-md bg-brand px-4 py-3 font-semibold text-white hover:bg-brand/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
                    Log in
                </button>
            </form>
        </section>
    </main>
</x-admin-layout>
