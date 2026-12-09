<?php

// Makes the three demo members and six sample listings.
// setup-demo.sh runs this file. Do not run it by hand.

use App\Models\Category;
use App\Models\User;
use Illuminate\Contracts\Console\Kernel;
use Illuminate\Support\Facades\Storage;

$backend = __DIR__.'/../backend';
require $backend.'/vendor/autoload.php';

// Start Laravel, so we can use its models.
$app = require $backend.'/bootstrap/app.php';
$app->make(Kernel::class)->bootstrap();

// Never write demo data anywhere except the throwaway SQLite file.
if (config('database.default') !== 'sqlite' || ! str_contains(config('database.connections.sqlite.database'), 'shelfie-demo-')) {
    exit("STOPPED: this is not the demo database.\n");
}

$members = [];
foreach (['Ana' => 'Ana Reyes', 'Ben' => 'Ben Santos', 'Cara' => 'Cara Lim'] as $short => $name) {
    $members[$short] = User::create([
        'name' => $name,
        'email' => strtolower($short).'@demo.test',
        'password' => 'ShelfieDemo2026!', // the User model hashes it
    ]);
}
$members['Ana']->forceFill(['location' => 'Sampaloc, Manila'])->save();

// Simple drawings for the items that have no sample photo.
function drawing(string $item): string
{
    $image = imagecreatetruecolor(600, 600);
    $color = fn (int $r, int $g, int $b) => imagecolorallocate($image, $r, $g, $b);

    $wall = $color(238, 232, 222);
    imagefill($image, 0, 0, $wall);
    imagefilledrectangle($image, 0, 470, 600, 600, $color(169, 113, 63)); // table
    $dark = $color(43, 43, 43);

    if ($item === 'kettle') {
        $steel = $color(185, 196, 203);
        imagefilledellipse($image, 310, 220, 200, 200, $dark); // handle
        imagefilledellipse($image, 310, 220, 144, 144, $wall); // hole in the handle
        imagefilledpolygon($image, [190, 330, 90, 220, 130, 200, 230, 270], $color(154, 166, 174)); // spout
        imagefilledpolygon($image, [200, 220, 420, 220, 470, 460, 150, 460], $steel); // body
        imagefilledrectangle($image, 150, 455, 470, 490, $dark); // base
        imagefilledellipse($image, 310, 215, 100, 40, $dark); // lid
    }

    if ($item === 'mouse') {
        imagefilledellipse($image, 300, 480, 260, 40, $color(125, 81, 44)); // shadow
        imagefilledellipse($image, 300, 300, 240, 370, $color(52, 60, 72));
        imagesetthickness($image, 6);
        imageline($image, 300, 120, 300, 270, $color(150, 160, 175));
        imageline($image, 185, 270, 415, 270, $color(150, 160, 175));
        imagefilledrectangle($image, 285, 165, 315, 235, $color(215, 220, 228)); // wheel
    }

    if ($item === 'calculator') {
        imagefilledrectangle($image, 165, 60, 435, 520, $color(45, 55, 70));
        imagefilledrectangle($image, 195, 90, 405, 185, $color(178, 204, 170)); // screen
        imagestring($image, 5, 330, 130, '3.14159', $dark);
        for ($row = 0; $row < 5; $row++) {
            for ($column = 0; $column < 4; $column++) {
                $x = 195 + $column * 56;
                $y = 215 + $row * 56;
                $key = $column === 3 ? $color(225, 130, 60) : $color(220, 222, 226);
                imagefilledrectangle($image, $x, $y, $x + 42, $y + 36, $key);
            }
        }
    }

    // imagejpeg() prints the picture, so catch the output in a variable.
    ob_start();
    imagejpeg($image, null, 90);

    return ob_get_clean();
}

$photo = fn (string $name) => file_get_contents(__DIR__."/../frontend/public/sample-photos/$name.jpg");

$listings = [
    // title, category, price in pesos, condition, photo, description
    ['Denim jacket', 'Clothes', 450, 'good', $photo('jacket'), 'Size medium. Worn a few times, no tears or stains.'],
    ['Intro to Programming textbook', 'Books', 250, 'good', $photo('books'), 'Used for one semester. Some pencil notes in chapter 3.'],
    ['Electric kettle', 'Home', 380, 'like_new', drawing('kettle'), '1.7 litres. Boils fast and switches off by itself.'],
    ['Potted snake plant', 'Decor', 180, 'good', $photo('plant'), 'Healthy plant in a white pot. Easy to look after.'],
    ['Wireless mouse', 'Gadgets', 300, 'like_new', drawing('mouse'), 'Comes with the USB receiver. Takes one AA battery.'],
    ['Scientific calculator', 'School', 350, 'fair', drawing('calculator'), 'All keys work. Small scratches on the cover.'],
];

foreach ($listings as $number => [$title, $categoryName, $pesos, $condition, $bytes, $description]) {
    $listing = $members['Ana']->listings()->create([
        'category_id' => Category::where('name', $categoryName)->firstOrFail()->id,
        'title' => $title,
        'description' => $description,
        'condition' => $condition,
        'price_centavos' => $pesos * 100,
    ]);

    // A fixed file name, so running this again does not pile up copies.
    $path = 'listings/demo-'.($number + 1).'.jpg';
    Storage::disk('supabase')->put($path, $bytes);
    $listing->images()->create(['path' => $path, 'position' => 0]);
}

echo "Added 3 members and 6 listings.\n";
