<x-admin-layout title="Categories">
    <div class="flex flex-wrap items-center justify-between gap-4">
        <h1 class="font-serif text-3xl font-bold tracking-tight">Categories</h1>
    </div>

    <form method="POST" action="{{ route('admin.categories.store') }}" class="mt-6 max-w-md">
        @csrf
        <label for="name" class="mb-2 block text-sm font-semibold">New category</label>
        <div class="flex flex-wrap gap-2">
            <input id="name" name="name" type="text" value="{{ old('name') }}" maxlength="50" required
                @if ($errors->hasAny(['name', 'slug'])) aria-invalid="true" aria-describedby="name-error" @endif
                class="h-11 min-w-0 flex-1 rounded-md border border-stone-500 bg-white px-3 caret-brand focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand aria-invalid:border-red-700">
            <x-admin-button>Add category</x-admin-button>
        </div>
        @if ($errors->hasAny(['name', 'slug']))
            <p id="name-error" class="mt-2 text-sm text-red-800">{{ $errors->first('name') ?: $errors->first('slug') }}</p>
        @endif
    </form>

    @if ($categories->isEmpty())
        <p class="mt-6 border-y border-stone-200 py-8 text-stone-700">{{ $categories->total() ? 'No categories on this page.' : 'No categories yet.' }}</p>
    @else
        <x-admin-table label="Categories" :columns="['Name', 'Slug', 'Listings', 'Actions']">
            @foreach ($categories as $category)
                <tr>
                    <td class="font-semibold">{{ $category->name }}</td>
                    <td>{{ $category->slug }}</td>
                    <td class="whitespace-nowrap">
                        {{ $category->listings_count }}
                        @if ($category->deleted_listings_count > 0)
                            (+{{ $category->deleted_listings_count }} deleted)
                        @endif
                    </td>
                    <td>
                        {{-- "relative" keeps the hidden sr-only text inside the scrolling table. --}}
                        <div class="relative flex items-center gap-2">
                            <a href="{{ route('admin.categories.edit', $category) }}" class="flex h-11 items-center rounded-full px-4 font-semibold hover:bg-stone-200/70 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand">Edit<span class="sr-only"> {{ $category->name }}</span></a>
                            {{-- @js turns the text into a safe JavaScript string, even if the name has quotes. --}}
                            <form method="POST" action="{{ route('admin.categories.destroy', $category) }}" onsubmit="return confirm(@js('Delete '.$category->name.'?'))">
                                @csrf
                                {{-- HTML forms only send GET and POST, so Laravel reads the real method from this. --}}
                                @method('DELETE')
                                <x-admin-button variant="danger">Delete<span class="sr-only"> {{ $category->name }}</span></x-admin-button>
                            </form>
                        </div>
                    </td>
                </tr>
            @endforeach
        </x-admin-table>
    @endif

    <div class="mt-6">{{ $categories->links() }}</div>
</x-admin-layout>
