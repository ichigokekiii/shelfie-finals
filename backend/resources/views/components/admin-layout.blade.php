@props(['title'])

<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <title>{{ $title }} | Shelfie Admin</title>
        @vite(['resources/css/app.css', 'resources/js/app.js'])
    </head>
    <body class="min-h-dvh bg-paper font-sans text-stone-900 antialiased selection:bg-brand selection:text-white">
        {{-- One width and gutter (16, 24 and 32px) for the header and every page, so their edges line up. --}}
        <header class="border-b border-stone-200">
            <div class="mx-auto flex w-full max-w-384 flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-6 lg:px-8">
                <p class="flex items-center gap-2">
                    <span class="font-serif text-2xl font-bold tracking-tight text-black sm:text-3xl">Shelfie</span>
                    <span class="rounded-full border border-brand px-2 py-0.5 text-xs font-semibold text-brand">Admin</span>
                </p>

                {{-- @can asks the "admin" Gate, so members on the 403 page see no admin links. --}}
                @can('admin')
                    <nav aria-label="Main" class="order-last flex w-full flex-wrap items-center gap-2 lg:order-none lg:w-auto">
                        @foreach (['admin.dashboard' => 'Dashboard', 'admin.categories.index' => 'Categories', 'admin.listings.index' => 'Listings', 'admin.users.index' => 'Users', 'admin.api-docs' => 'API docs'] as $name => $label)
                            <a href="{{ route($name) }}" @if (request()->routeIs($name)) aria-current="page" @endif
                                class="flex h-11 items-center rounded-full px-4 font-semibold hover:bg-stone-200/70 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand aria-[current=page]:text-brand aria-[current=page]:underline aria-[current=page]:underline-offset-8">
                                {{ $label }}
                            </a>
                        @endforeach
                        <a href="{{ config('app.frontend_url') }}"
                            class="flex h-11 items-center rounded-full px-4 font-semibold text-brand hover:bg-stone-200/70 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand">
                            Back to main screen
                        </a>
                    </nav>
                @endcan

                @auth
                    <form method="POST" action="{{ route('admin.logout') }}" class="ml-auto">
                        @csrf
                        <button type="submit" class="h-11 cursor-pointer rounded-full px-4 font-semibold hover:bg-stone-200/70 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand">
                            Log out
                        </button>
                    </form>
                @endauth
            </div>
        </header>

        <main class="mx-auto w-full max-w-384 px-4 py-8 sm:px-6 lg:px-8">
            {{-- A "flash" message is saved in the session for the next page only, e.g. back()->with('status', '...'). --}}
            @if (session('status'))
                <p role="status" class="mb-6 rounded-md border border-brand bg-white px-4 py-3 font-semibold text-brand">{{ session('status') }}</p>
            @endif
            @if (session('error'))
                <p role="alert" class="mb-6 rounded-md border border-red-700 bg-white px-4 py-3 font-semibold text-red-800">{{ session('error') }}</p>
            @endif

            {{ $slot }}
        </main>
    </body>
</html>
