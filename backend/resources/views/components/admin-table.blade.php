@props(['label', 'columns'])

{{-- Wide tables scroll sideways on phones. tabindex lets keyboard users scroll them too. --}}
<div role="region" aria-label="{{ $label }}" tabindex="0" class="mt-6 overflow-x-auto border-y border-stone-200 focus-visible:outline-3 focus-visible:outline-brand">
    <table class="w-full text-left text-sm">
        <thead class="border-b border-stone-200">
            <tr>
                @foreach ($columns as $column)
                    <th scope="col" class="px-3 py-3 font-semibold whitespace-nowrap first:pl-0 last:pr-0">{{ $column }}</th>
                @endforeach
            </tr>
        </thead>
        <tbody class="divide-y divide-stone-200 [&_td]:px-3 [&_td]:py-2 [&_td:first-child]:pl-0 [&_td:last-child]:pr-0">
            {{ $slot }}
        </tbody>
    </table>
</div>
