{{-- A button for an action that is not built yet. It stays disabled until it works. --}}
<button type="button" disabled {{ $attributes->merge(['class' => 'h-11 cursor-not-allowed rounded-full border border-stone-300 px-4 text-sm font-semibold text-stone-400']) }}>
    {{ $slot }}
</button>
