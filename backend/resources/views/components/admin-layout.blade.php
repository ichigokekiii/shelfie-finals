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

                {{-- A "named slot": a page fills it with <x-slot:nav> to add its links here. --}}
                @isset($nav)
                    <nav aria-label="Main" class="order-last flex w-full flex-wrap items-center gap-2 md:order-none md:w-auto">
                        {{ $nav }}
                    </nav>
                @endisset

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
            {{ $slot }}
        </main>
    </body>
</html>
