<?php

use App\Models\Category;
use App\Models\Listing;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->withoutVite();
    $this->admin = User::factory()->admin()->create();
});

it('adds a category with a slug made from its name', function () {
    $this->actingAs($this->admin)->post('/admin/categories', ['name' => 'Toys'])
        ->assertRedirect('/admin/categories')
        ->assertSessionHas('status', 'Added Toys.');

    $this->assertDatabaseHas('categories', ['name' => 'Toys', 'slug' => 'toys']);
});

it('rejects a name that is taken or has no letters or numbers', function (string $name, string $message) {
    Category::factory()->create(['name' => 'Books', 'slug' => 'books']);

    $this->actingAs($this->admin)->post('/admin/categories', ['name' => $name])
        ->assertSessionHasErrors(['slug' => $message]);

    $this->assertDatabaseCount('categories', 1);
})->with([
    [' books ', 'A category with this name already exists.'],
    ['Books!', 'A category with this name already exists.'],
    ['!!!', 'Use at least one letter or number.'],
    ['@', 'Use at least one letter or number.'],
]);

it('rejects a missing, too long or non-text name', function (mixed $name) {
    $this->actingAs($this->admin)->post('/admin/categories', ['name' => $name])
        ->assertSessionHasErrors('name');

    $this->assertDatabaseCount('categories', 0);
})->with(['empty' => '', 'too long' => str_repeat('a', 51), 'a list' => [['Toys']]]);

it('shows the error under the name field and keeps what was typed', function () {
    Category::factory()->create(['name' => 'Books', 'slug' => 'books']);

    $this->actingAs($this->admin)->from('/admin/categories')->followingRedirects()
        ->post('/admin/categories', ['name' => 'Books!'])
        ->assertSee('value="Books!"', false)
        ->assertSeeInOrder(['id="name"', 'id="name-error"', 'A category with this name already exists.'], false);
});

it('names each row\'s Edit and Delete after the category', function () {
    Category::factory()->create(['name' => 'Toys', 'slug' => 'toys']);

    $this->actingAs($this->admin)->get('/admin/categories')
        ->assertSee([
            '<div class="relative flex items-center gap-2">',
            'Edit<span class="sr-only"> Toys</span>',
            'Delete<span class="sr-only"> Toys</span>',
        ], false);
});

it('shows the edit form with the current name', function () {
    $category = Category::factory()->create(['name' => 'Toys', 'slug' => 'toys']);

    $this->actingAs($this->admin)->get("/admin/categories/{$category->id}/edit")
        ->assertOk()
        ->assertSee(['for="name"', 'value="Toys"', 'href="'.route('admin.categories.index').'"'], false)
        ->assertSeeText(['Save', 'Cancel']);
});

it('renames a category and updates its slug', function () {
    $category = Category::factory()->create(['name' => 'Toys', 'slug' => 'toys']);

    $this->actingAs($this->admin)->patch("/admin/categories/{$category->id}", ['name' => 'Board Games'])
        ->assertRedirect('/admin/categories')
        ->assertSessionHas('status', 'Saved Board Games.');

    $this->assertDatabaseHas('categories', ['id' => $category->id, 'name' => 'Board Games', 'slug' => 'board-games']);
});

it('saves a category under the name it already has', function () {
    $category = Category::factory()->create(['name' => 'Toys', 'slug' => 'toys']);

    $this->actingAs($this->admin)->patch("/admin/categories/{$category->id}", ['name' => 'Toys'])
        ->assertSessionHasNoErrors()
        ->assertSessionHas('status', 'Saved Toys.');
});

it('rejects renaming a category to the name of another one', function () {
    Category::factory()->create(['name' => 'Books', 'slug' => 'books']);
    $category = Category::factory()->create(['name' => 'Toys', 'slug' => 'toys']);

    $this->actingAs($this->admin)->patch("/admin/categories/{$category->id}", ['name' => 'BOOKS'])
        ->assertSessionHasErrors(['slug' => 'A category with this name already exists.']);

    $this->assertDatabaseHas('categories', ['id' => $category->id, 'name' => 'Toys', 'slug' => 'toys']);
});

it('deletes an empty category', function () {
    $category = Category::factory()->create(['name' => 'Toys']);

    $this->actingAs($this->admin)->from('/admin/categories')->delete("/admin/categories/{$category->id}")
        ->assertRedirect('/admin/categories')
        ->assertSessionHas('status', 'Deleted Toys.');

    $this->assertModelMissing($category);
});

it('keeps a category that still has a listing', function (bool $softDeleted) {
    $category = Category::factory()->create(['name' => 'Toys']);
    $listing = Listing::factory()->for($category)->create();

    if ($softDeleted) {
        $listing->delete();
    }

    $this->actingAs($this->admin)->from('/admin/categories')->delete("/admin/categories/{$category->id}")
        ->assertRedirect('/admin/categories')
        ->assertSessionHas('error', 'Toys still has 1 listing, so it cannot be deleted.');

    $this->assertModelExists($category);
})->with(['a live listing' => false, 'only a soft-deleted listing' => true]);

it('says how many listings block a delete', function () {
    $category = Category::factory()->create(['name' => 'Toys']);
    Listing::factory()->count(2)->for($category)->create();

    $this->actingAs($this->admin)->delete("/admin/categories/{$category->id}")
        ->assertSessionHas('error', 'Toys still has 2 listings, so it cannot be deleted.');
});

it('counts deleted listings separately', function () {
    $category = Category::factory()->create(['name' => 'Toys', 'slug' => 'toys']);
    Listing::factory()->for($category)->create()->delete();

    $this->actingAs($this->admin)->get('/admin/categories')
        ->assertSeeTextInOrder(['Toys', 'toys', '0 (+1 deleted)']);
});

it('offers a labelled add form and edit and delete controls', function () {
    $category = Category::factory()->create();

    $this->actingAs($this->admin)->get('/admin/categories')
        ->assertSee(['for="name"', 'New category', 'Add category'], false)
        ->assertSee('href="'.route('admin.categories.edit', $category).'"', false)
        ->assertSeeInOrder(['action="'.route('admin.categories.destroy', $category).'"', 'confirm(', 'Delete'], false);
});

it('keeps a hostile name from breaking out of the confirm dialog', function () {
    $b = chr(92); // a backslash
    Category::factory()->create(['name' => '\'"<script>alert(1)</script>']);

    $this->actingAs($this->admin)->get('/admin/categories')
        ->assertDontSee('<script>alert(1)', false)
        // @js writes quotes and angle brackets as codes, so the text stays inside the string.
        ->assertSee("confirm('Delete {$b}u0027{$b}u0022{$b}u003Cscript", false);
});

it('answers 404 for a category id that is not a number', function () {
    $this->actingAs($this->admin)->get('/admin/categories/abc/edit')->assertNotFound();
});

dataset('category actions', [
    'add' => ['post', '/admin/categories'],
    'edit' => ['get', '/admin/categories/{id}/edit'],
    'update' => ['patch', '/admin/categories/{id}'],
    'delete' => ['delete', '/admin/categories/{id}'],
]);

it('sends a guest to the admin login', function (string $method, string $url) {
    $category = Category::factory()->create();

    $this->{$method}(str_replace('{id}', $category->id, $url))->assertRedirect('/admin/login');
})->with('category actions');

it('forbids a member', function (string $method, string $url) {
    $category = Category::factory()->create();

    $this->actingAs(User::factory()->create())
        ->{$method}(str_replace('{id}', $category->id, $url))
        ->assertForbidden();

    $this->assertModelExists($category);
})->with('category actions');
