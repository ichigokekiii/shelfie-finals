<x-admin-layout title="Categories">
    <div class="flex flex-wrap items-center justify-between gap-4">
        <h1 class="font-serif text-3xl font-bold tracking-tight">Categories</h1>
        <x-admin-button>Add category</x-admin-button>
    </div>
    <p class="mt-2 text-stone-700">This page is read only for now. Adding, editing and deleting are coming later.</p>

    @if ($categories->isEmpty())
        <p class="mt-6 border-y border-stone-200 py-8 text-stone-700">{{ $categories->total() ? 'No categories on this page.' : 'No categories yet.' }}</p>
    @else
        <x-admin-table label="Categories" :columns="['Name', 'Slug', 'Listings', 'Actions']">
            @foreach ($categories as $category)
                <tr>
                    <td class="font-semibold">{{ $category->name }}</td>
                    <td>{{ $category->slug }}</td>
                    <td>{{ $category->listings_count }}</td>
                    <td>
                        <div class="flex gap-2">
                            <x-admin-button>Edit</x-admin-button>
                            <x-admin-button>Delete</x-admin-button>
                        </div>
                    </td>
                </tr>
            @endforeach
        </x-admin-table>
    @endif

    <div class="mt-6">{{ $categories->links() }}</div>
</x-admin-layout>
