<x-admin-layout title="Users">
    <div class="flex flex-wrap items-center justify-between gap-4">
        <h1 class="font-serif text-3xl font-bold tracking-tight">Users</h1>
        <x-admin-button>Add user</x-admin-button>
    </div>
    <p class="mt-2 text-stone-700">This page is read only for now. Adding, editing and deleting are coming later.</p>

    {{-- The signed-in admin is a user too, so only a page number past the end can be empty. --}}
    @if ($users->isEmpty())
        <p class="mt-6 border-y border-stone-200 py-8 text-stone-700">No users on this page.</p>
    @else
        <x-admin-table label="Users" :columns="['Name', 'Email', 'Role', 'Listings', 'Joined', 'Actions']">
            @foreach ($users as $user)
                <tr>
                    <td class="font-semibold">{{ $user->name }}</td>
                    <td>{{ $user->email }}</td>
                    <td>{{ ucfirst($user->role) }}</td>
                    <td>{{ $user->listings_count }}</td>
                    <td class="whitespace-nowrap">{{ $user->created_at->format('M j, Y') }}</td>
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

    <div class="mt-6">{{ $users->links() }}</div>
</x-admin-layout>
