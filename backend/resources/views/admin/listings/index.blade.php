<x-admin-layout title="Listings">
    <div class="flex flex-wrap items-center justify-between gap-4">
        <h1 class="font-serif text-3xl font-bold tracking-tight">Listings</h1>
    </div>

    @if ($listings->isEmpty())
        <p class="mt-6 border-y border-stone-200 py-8 text-stone-700">{{ $listings->total() ? 'No listings on this page.' : 'No listings yet.' }}</p>
    @else
        <x-admin-table label="Listings" :columns="['Title', 'Seller', 'Category', 'Price', 'Status', 'Visibility']">
            @foreach ($listings as $listing)
                <tr>
                    <td class="min-w-40 font-semibold">{{ $listing->title }}</td>
                    <td>{{ $listing->seller->name }}</td>
                    <td>{{ $listing->category->name }}</td>
                    {{-- Prices are stored in centavos, so divide by 100 to show pesos. --}}
                    <td class="whitespace-nowrap">₱{{ number_format($listing->price_centavos / 100, 2) }}</td>
                    <td>{{ ucfirst($listing->status) }}</td>
                    <td>{{ $listing->is_hidden ? 'Hidden' : 'Shown' }}</td>
                </tr>
            @endforeach
        </x-admin-table>
    @endif

    <div class="mt-6">{{ $listings->links() }}</div>
</x-admin-layout>
