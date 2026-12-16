<template>
  <svg aria-hidden="true" viewBox="0 0 600 510" fill="none" stroke="#afacdf">
    <defs>
      <linearGradient id="lid" x2="1" y2="1">
        <stop stop-color="#474372" />
        <stop offset="1" stop-color="#10152e" />
      </linearGradient>
      <radialGradient id="screen">
        <stop stop-color="#224354" />
        <stop offset="1" stop-color="#0a1329" />
      </radialGradient>
      <pattern id="lines" width="5" height="5" patternUnits="userSpaceOnUse">
        <path d="M0 5L5 0" stroke="#9591c9" stroke-width=".65" />
      </pattern>
      <path id="star" d="M0-14Q0 0 10 0Q0 0 0 14Q0 0 -10 0Q0 0 0-14" fill="#ffdf9f" stroke="none" />
    </defs>
    <g transform="translate(307 249)" stroke="#9b9ad0" stroke-width=".65">
      <circle r="207" />
      <circle r="198" stroke-dasharray="1 6" stroke-width="5" />
      <circle r="162" stroke-dasharray="3 7" />
      <circle r="149" />
      <ellipse rx="282" ry="109" transform="rotate(-28)" />
      <ellipse rx="275" ry="86" transform="rotate(22)" />
      <path d="M0-238V237M-253 0H246M-180 -180L180 180M-180 180L180 -180" stroke-dasharray="3 5" />
      <path
        v-for="n in 60"
        :key="n"
        :transform="'rotate(' + n * 6 + ')'"
        :d="n % 5 ? 'M0-207V-213' : 'M0-207V-222'"
      />
    </g>
    <use
      v-for="n in 80"
      :key="n"
      href="#star"
      :transform="
        'translate(' +
        (20 + ((n * 73) % 550)) +
        ' ' +
        (25 + ((n * n * 37) % 447)) +
        ') scale(' +
        (n % 11 ? 0.12 : 0.85) +
        ')'
      "
    />
    <g stroke="#c5c3ed" stroke-width="1.5" stroke-linejoin="round">
      <path d="M93 358L305 293L500 349L288 438Z" fill="url(#lines)" opacity=".7" stroke="none" />
      <path d="M99 331L312 274L503 328V341L293 418L99 345Z" fill="url(#lid)" />
      <path d="M99 331L312 274L503 328L293 405Z" fill="#414468" />
      <path d="M310 278L448 319L311 364L175 321Z" fill="#090d1e" />
      <path
        d="M312 274L296 119Q296 107 308 113L466 150Q477 152 478 164L503 328Z"
        fill="url(#lid)"
      />
      <path d="M312 274L290 117Q289 106 300 109L457 149Q468 151 470 163L495 326Z" fill="#191c38" />
      <g transform="matrix(1 .26 .145 1 302 121)">
        <rect width="156" height="145" rx="3" fill="url(#screen)" />
        <g stroke="#72efdc">
          <circle cx="78" cy="72" r="52" stroke-dasharray="1 4" />
          <circle cx="78" cy="72" r="46" />
          <path d="M28 72Q78 11 128 72Q78 133 28 72Z" />
          <circle cx="78" cy="72" r="27" />
          <path d="M78 25V119M16 72H140" stroke-dasharray="2 4" />
          <use href="#star" transform="translate(78 72) scale(1.36)" />
        </g>
      </g>
      <g transform="matrix(1 .3 -1.55 .49 310 282)" fill="#141831" stroke-width="1">
        <rect
          v-for="n in 65"
          :key="n"
          :x="((n - 1) % 13) * 10"
          :y="Math.floor((n - 1) / 13) * 16"
          width="8"
          height="13"
          rx="1"
        />
      </g>
      <path d="M217 343L279 362L241 375L178 355Z M293 405V418 M483 342L453 353" />
      <path d="M343 394L358 389" stroke="#72efdc" stroke-width="3" />
    </g>
    <g stroke="#72efdc" stroke-width="2" stroke-linecap="round">
      <path d="M162 167Q204 119 246 167M175 180Q204 147 233 180M189 193Q204 176 219 193" />
      <circle cx="204" cy="206" r="3" fill="#72efdc" />
    </g>
    <g stroke="#ecc684">
      <path d="M350 367L403 419H475M204 149L149 95H98M440 307L518 272H545" />
      <circle cx="350" cy="367" r="4" fill="#ecc684" />
      <circle cx="440" cy="307" r="4" fill="#ecc684" />
      <circle cx="494" cy="419" r="19" fill="#11152b" />
      <circle cx="79" cy="95" r="19" fill="#11152b" />
      <circle cx="564" cy="272" r="19" fill="#11152b" />
    </g>
    <g fill="#ecc684" stroke="none" font-family="Georgia" font-size="19" text-anchor="middle">
      <text x="494" y="425">I</text>
      <text x="79" y="101">II</text>
      <text x="564" y="278">III</text>
    </g>
  </svg>
</template>
