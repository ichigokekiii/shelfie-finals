@props(['variant' => 'default'])

@php
    // "danger" is for actions such as Delete and Block.
    $colors = $variant === 'danger'
        ? 'border-red-300 text-red-800 hover:bg-red-50'
        : 'border-stone-300 text-stone-900 hover:bg-stone-200/70';
@endphp

{{-- merge() keeps these defaults and adds the caller's attributes. A caller's "type" replaces "submit". --}}
<button {{ $attributes->merge(['type' => 'submit', 'class' => 'h-11 cursor-pointer rounded-full border px-4 text-sm font-semibold focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand '.$colors]) }}>
    {{ $slot }}
</button>
