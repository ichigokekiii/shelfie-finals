<x-admin-layout title="Users">
    <div class="flex flex-wrap items-center justify-between gap-4">
        <h1 class="font-serif text-3xl font-bold tracking-tight">Users</h1>
    </div>

    {{-- The signed-in admin is a user too, so only a page number past the end can be empty. --}}
    @if ($users->isEmpty())
        <p class="mt-6 border-y border-stone-200 py-8 text-stone-700">No users on this page.</p>
    @else
        <x-admin-table label="Users" :columns="['Name', 'Email', 'Role', 'Listings', 'Joined', 'Status', 'Actions']">
            @foreach ($users as $user)
                <tr>
                    <td class="font-semibold">{{ $user->name }}</td>
                    <td>{{ $user->email }}</td>
                    <td>{{ ucfirst($user->role) }}</td>
                    <td>{{ $user->listings_count }}</td>
                    <td class="whitespace-nowrap">{{ $user->created_at->format('M j, Y') }}</td>
                    <td>{{ $user->isBlocked() ? 'Blocked' : 'Active' }}</td>
                    <td>
                        {{-- Admins cannot be blocked, so their rows have no button. --}}
                        @if (! $user->isAdmin())
                            {{-- "relative" keeps the hidden sr-only text inside the scrolling table. --}}
                            <div class="relative">
                                @if ($user->isBlocked())
                                    <form method="POST" action="{{ route('admin.users.unblock', $user) }}">
                                        @csrf
                                        @method('PATCH')
                                        <x-admin-button>Unblock<span class="sr-only"> {{ $user->name }}</span></x-admin-button>
                                    </form>
                                @else
                                    {{-- @js turns the text into a safe JavaScript string, even if the name has quotes. --}}
                                    <form method="POST" action="{{ route('admin.users.block', $user) }}" onsubmit="return confirm(@js('Block '.$user->name.'?'))">
                                        @csrf
                                        @method('PATCH')
                                        <x-admin-button variant="danger">Block<span class="sr-only"> {{ $user->name }}</span></x-admin-button>
                                    </form>
                                @endif
                            </div>
                        @endif
                    </td>
                </tr>
            @endforeach
        </x-admin-table>
    @endif

    <div class="mt-6">{{ $users->links() }}</div>
</x-admin-layout>
