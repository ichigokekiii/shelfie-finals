<x-admin-layout title="Edit category">
    <h1 class="font-serif text-3xl font-bold tracking-tight">Edit category</h1>

    <form method="POST" action="{{ route('admin.categories.update', $category) }}" class="mt-6 max-w-md">
        @csrf
        @method('PATCH')
        <label for="name" class="mb-2 block text-sm font-semibold">Name</label>
        <input id="name" name="name" type="text" value="{{ old('name', $category->name) }}" maxlength="50" required
            @if ($errors->hasAny(['name', 'slug'])) aria-invalid="true" aria-describedby="name-error" @endif
            class="h-11 w-full rounded-md border border-stone-500 bg-white px-3 caret-brand focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand aria-invalid:border-red-700">
        @if ($errors->hasAny(['name', 'slug']))
            <p id="name-error" class="mt-2 text-sm text-red-800">{{ $errors->first('name') ?: $errors->first('slug') }}</p>
        @endif

        <div class="mt-5 flex items-center gap-2">
            <x-admin-button>Save</x-admin-button>
            <a href="{{ route('admin.categories.index') }}" class="flex h-11 items-center rounded-full px-4 font-semibold hover:bg-stone-200/70 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand">Cancel</a>
        </div>
    </form>
</x-admin-layout>
