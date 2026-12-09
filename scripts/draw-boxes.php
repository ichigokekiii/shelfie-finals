<?php

// Draws the boxes from shelfie:detect on the photo, so we can see if they fit.
// Usage: php scripts/draw-boxes.php <photo> <result.json> <out.jpg> [--thousand]
// Works with both outputs of shelfie:detect: fraction boxes (default) and the corners from --raw.
// For --raw output, add --thousand when the coordinates are on a 0 to 1000 scale, not pixels.

if ($argc < 4) {
    exit("Usage: php scripts/draw-boxes.php <photo> <result.json> <out.jpg> [--thousand]\n");
}

[, $photo, $json, $out] = $argv;

$image = imagecreatefromstring(file_get_contents($photo));
$result = json_decode(file_get_contents($json), true);

if (! $image || ! isset($result['items'])) {
    fwrite(STDERR, "Could not read the photo or the result file.\n");
    exit(1);
}

$thousand = in_array('--thousand', $argv, true);
$scaleX = $thousand ? imagesx($image) / 1000 : 1;
$scaleY = $thousand ? imagesy($image) / 1000 : 1;
$red = imagecolorallocate($image, 255, 0, 0);
imagesetthickness($image, 4);

foreach ($result['items'] as $item) {
    $box = $item['box'];

    if (array_is_list($box)) {
        // Raw corners [x1, y1, x2, y2].
        [$x1, $y1, $x2, $y2] = $box;
        $left = (int) round($x1 * $scaleX);
        $top = (int) round($y1 * $scaleY);
        $right = (int) round($x2 * $scaleX);
        $bottom = (int) round($y2 * $scaleY);
    } else {
        // Fractions of the photo.
        $left = (int) round($box['x'] * imagesx($image));
        $top = (int) round($box['y'] * imagesy($image));
        $right = (int) round(($box['x'] + $box['width']) * imagesx($image));
        $bottom = (int) round(($box['y'] + $box['height']) * imagesy($image));
    }

    imagerectangle($image, $left, $top, $right, $bottom, $red);
    imagestring($image, 5, $left + 6, $top + 6, $item['label'], $red);
}

imagejpeg($image, $out);
echo "Wrote $out with ".count($result['items'])." boxes.\n";
