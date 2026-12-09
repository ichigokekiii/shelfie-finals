<x-admin-layout title="Log in">
    <section aria-labelledby="login-heading" class="mx-auto max-w-sm py-8">
        <h1 id="login-heading" class="mb-6 font-serif text-3xl font-bold tracking-tight">Log in</h1>

        <form method="POST" action="{{ route('admin.login.store') }}" class="space-y-5">
            @csrf

            <div>
                <label for="email" class="mb-2 block text-sm font-semibold">Email</label>
                <input id="email" name="email" type="email" value="{{ old('email') }}" autocomplete="username" required
                    @error('email') aria-invalid="true" aria-describedby="email-error" @enderror
                    class="w-full rounded-md border border-stone-500 bg-white px-3 py-3 caret-brand focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand aria-invalid:border-red-700">
                @error('email')
                    <p id="email-error" class="mt-2 text-sm text-red-800">{{ $message }}</p>
                @enderror
            </div>

            <div>
                <label for="password" class="mb-2 block text-sm font-semibold">Password</label>
                <input id="password" name="password" type="password" autocomplete="current-password" required
                    @error('password') aria-invalid="true" aria-describedby="password-error" @enderror
                    class="w-full rounded-md border border-stone-500 bg-white px-3 py-3 caret-brand focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand aria-invalid:border-red-700">
                @error('password')
                    <p id="password-error" class="mt-2 text-sm text-red-800">{{ $message }}</p>
                @enderror
            </div>

            <button type="submit" class="h-11 w-full cursor-pointer rounded-full bg-brand px-4 font-semibold text-white hover:bg-brand/90 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand">
                Log in
            </button>
        </form>
    </section>
</x-admin-layout>
