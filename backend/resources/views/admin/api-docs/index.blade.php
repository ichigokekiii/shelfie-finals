<x-admin-layout title="API docs">
    <h1 class="font-serif text-3xl font-bold tracking-tight">API docs</h1>
    <p class="mt-2 max-w-prose text-stone-700">
        The listing routes agreed in the API contract. Some may not be built yet. Prices are whole centavos,
        and writes need the CSRF cookie from /sanctum/csrf-cookie first.
    </p>

    <h2 class="mt-8 font-serif text-xl font-bold">Error cases</h2>
    <p class="mt-2 max-w-prose text-stone-700">Each route below lists which of these it can return.</p>
    <x-admin-table label="Error cases" :columns="['Status', 'Meaning', 'Example body']">
        @foreach ($errorCases as $case)
            <tr class="align-top">
                <td class="font-semibold">{{ $case['status'] }}</td>
                <td>{{ $case['meaning'] }}</td>
                <td><pre tabindex="0" class="overflow-x-auto text-xs">{{ json_encode($case['body'], JSON_UNESCAPED_SLASHES) }}</pre></td>
            </tr>
        @endforeach
    </x-admin-table>

    <div class="mt-6 divide-y divide-stone-200 border-y border-stone-200">
        @foreach ($routes as $route)
            <section class="py-6">
                <h2 class="font-serif text-xl font-bold break-all">
                    <span class="text-brand">{{ $route['method'] }}</span> {{ $route['path'] }}
                </h2>
                <p class="mt-2 text-stone-700">{{ $route['summary'] }}</p>
                <p class="mt-1 text-sm text-stone-700">Who: {{ $route['auth'] }}. Errors: {{ $route['errors'] }}.</p>

                <div class="mt-4 grid gap-4 lg:grid-cols-2">
                    <div class="min-w-0">
                        <h3 class="text-sm font-semibold">Example request</h3>
                        <pre tabindex="0" class="mt-2 overflow-x-auto rounded-md border border-stone-200 bg-white p-3 text-xs">{{ $route['request'] }}</pre>
                    </div>
                    <div class="min-w-0">
                        <h3 class="text-sm font-semibold">Response: {{ $route['status'] }}</h3>
                        @if ($route['response'])
                            <pre tabindex="0" class="mt-2 max-h-80 overflow-auto rounded-md border border-stone-200 bg-white p-3 text-xs">{{ json_encode($route['response'], JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES) }}</pre>
                        @else
                            <p class="mt-2 text-sm text-stone-700">No body.</p>
                        @endif
                    </div>
                </div>
            </section>
        @endforeach
    </div>
</x-admin-layout>
