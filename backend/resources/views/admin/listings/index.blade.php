<x-admin-layout title="Listings">
    <div class="flex flex-wrap items-center justify-between gap-4">
        <h1 class="font-serif text-3xl font-bold tracking-tight">Listings</h1>
        <x-admin-button>Add listing</x-admin-button>
    </div>
    <p class="mt-2 text-stone-700">This page is read only for now. Adding, editing, hiding and deleting are coming later.</p>

    @if ($listings->isEmpty())
        <p class="mt-6 border-y border-stone-200 py-8 text-stone-700">{{ $listings->total() ? 'No listings on this page.' : 'No listings yet.' }}</p>
    @else
        <x-admin-table label="Listings" :columns="['Title', 'Seller', 'Category', 'Price', 'Status', 'Visibility', 'Actions']">
            @foreach ($listings as $listing)
                <tr>
                    <td class="min-w-40 font-semibold">{{ $listing->title }}</td>
                    <td>{{ $listing->seller->name }}</td>
                    <td>{{ $listing->category->name }}</td>
                    {{-- Prices are stored in centavos, so divide by 100 to show pesos. --}}
                    <td class="whitespace-nowrap">₱{{ number_format($listing->price_centavos / 100, 2) }}</td>
                    <td>{{ ucfirst($listing->status) }}</td>
                    <td>{{ $listing->is_hidden ? 'Hidden' : 'Shown' }}</td>
                    <td>
                        <div class="flex gap-2">
                            <x-admin-button>Edit</x-admin-button>
                            <x-admin-button>{{ $listing->is_hidden ? 'Unhide' : 'Hide' }}</x-admin-button>
                            <x-admin-button>Delete</x-admin-button>
                        </div>
                    </td>
                </tr>
            @endforeach
        </x-admin-table>
    @endif

    <div class="mt-6">{{ $listings->links() }}</div>
</x-admin-layout>
