import type { ReactNode } from 'react'

// Nanban himself, drawn in code so he stays sharp at any size.
// Each data-part is a separate piece, so it can be moved on its own. Later pieces sit on top of earlier ones.

const INK = '#1e120d'
const HAIR = '#1e1e1b'
const SKIN = '#ffa45e'
const SKIN_SHADE = '#e27c43'
const RED = '#db4a45'
const RED_SHADE = '#b23632'
const RED_LINE = '#6b1616'
const SHIRT = '#fdd598'
const SHIRT_SHADE = '#d9ae75'
const CLOTH = '#fff5ee'
const CLOTH_SHADE = '#ddd0cb'
const CLOTH_INSIDE = '#a9a09d'
const CREASE = '#7d7371'
const GOLD = '#fdb506'
const GOLD_SHADE = '#e08a0c'
const LEATHER = '#55331f'

/** An outline with nothing inside it. */
const line = { fill: 'none', stroke: INK }

function Feet() {
  return (
    <g data-part="feet">
      {/* The foot on the left */}
      <path fill={SKIN} d="M154 1262C144 1296 126 1312 108 1322L236 1386C246 1350 238 1332 240 1316L250 1278C214 1256 180 1254 154 1262Z" />
      <path fill={SKIN_SHADE} stroke="none" d="M156 1262L148 1292C184 1274 222 1292 234 1334L240 1316L250 1278C214 1256 180 1254 156 1262Z" />
      <path {...line} d="M154 1262C142 1298 124 1312 108 1322M250 1278L240 1316C238 1332 246 1350 238 1380" />
      <path fill={LEATHER} d="M66 1376C54 1384 55 1398 62 1405C84 1422 200 1422 236 1409C252 1400 250 1378 242 1372Z" />
      <path fill={SKIN} d="M70 1378C62 1350 92 1338 124 1337C176 1336 220 1358 224 1388C200 1394 160 1394 122 1390C96 1390 73 1387 70 1378Z" />
      <path fill={LEATHER} d="M82 1348C90 1322 120 1313 156 1314C204 1318 236 1350 241 1386L222 1388C216 1360 190 1340 150 1338C122 1337 98 1340 82 1348Z" />
      <path {...line} strokeWidth="6" d="M103 1358C90 1368 88 1380 92 1388M131 1358C118 1366 114 1380 121 1390M162 1392C146 1386 148 1360 172 1352C200 1346 222 1364 222 1388" />

      {/* The foot on the right */}
      <path fill={SKIN} stroke="none" d="M480 1326C474 1345 474 1360 480 1374L700 1382L646 1306L608 1288C570 1306 530 1320 480 1326Z" />
      <path fill={SKIN_SHADE} stroke="none" d="M480 1326C474 1345 474 1360 480 1374L580 1377C540 1374 520 1366 522 1360C532 1340 580 1312 618 1298L608 1288Z" />
      <path {...line} d="M480 1326C474 1345 474 1360 480 1374M608 1290L646 1308" />
      <path fill={LEATHER} d="M474 1364C464 1372 464 1385 473 1392C540 1404 640 1412 690 1408C726 1404 745 1396 745 1384C746 1375 742 1371 736 1369L700 1384L480 1373Z" />
      <path fill={SKIN} d="M600 1381C606 1350 640 1334 680 1331C712 1336 738 1350 738 1372C720 1386 660 1388 600 1381Z" />
      <path fill={LEATHER} d="M566 1378C578 1338 610 1304 652 1308C672 1311 688 1322 692 1332C650 1330 612 1350 602 1382Z" />
      <path {...line} strokeWidth="6" d="M656 1337C668 1340 680 1345 686 1350M674 1351C702 1346 716 1362 704 1382M702 1338C722 1350 728 1364 722 1380" />
    </g>
  )
}

function Veshti() {
  const shape =
    'M264 845C240 930 200 1010 160 1110C140 1160 130 1220 126 1274C128 1278 132 1276 138 1272C170 1256 210 1256 250 1278C290 1296 330 1316 385 1318L384 1330C420 1339 490 1334 540 1316C580 1302 606 1288 636 1281C626 1230 606 1130 607 1058C622 980 624 920 625 858L520 800Z'
  return (
    <g data-part="veshti">
      <path fill={CLOTH_INSIDE} d="M126 1274C128 1284 134 1289 142 1291L153 1264ZM248 1276L242 1311C270 1321 320 1319 352 1313ZM606 1290L622 1298C632 1294 637 1288 636 1280Z" />
      <path fill={CLOTH} stroke="none" d={shape} />
      <path fill={CLOTH_SHADE} stroke="none" d="M264 846L625 846L625 884C590 896 550 902 516 903L470 906C400 904 350 890 300 878C280 920 250 956 218 982ZM464 906C440 1030 400 1170 354 1312L385 1318L470 906Z" />
      <path fill={GOLD} stroke="none" d="M133 1222C170 1200 220 1204 270 1224C320 1246 360 1257 400 1262L392 1291C340 1284 300 1264 260 1246C210 1226 170 1232 131 1249ZM399 1267C470 1280 530 1268 570 1248C595 1238 610 1234 625 1234L630 1260C600 1261 570 1278 530 1290C480 1304 430 1302 393 1293ZM505 850L526 888C510 1000 480 1160 465 1329L437 1330C448 1200 480 1010 505 888Z" />
      <path fill={GOLD_SHADE} stroke="none" d="M368 1256L400 1262L392 1291L359 1285ZM442 1273L471 1273L467 1300L439 1300Z" />
      <path fill={CREASE} stroke="none" d="M437 893C402 950 340 1006 268 1034C340 996 392 944 430 893ZM461 905C412 1032 320 1130 214 1174C312 1124 404 1022 456 910Z" />
      <path fill={CLOTH_SHADE} stroke={CREASE} strokeWidth="1.5" d="M528 918C538 1040 566 1150 599 1216C552 1140 522 1040 528 918ZM573 880C584 910 588 940 588 970C580 940 574 910 573 880Z" />
      <path {...line} d="M470 890C450 1010 420 1160 384 1330" />
      <path fill={INK} stroke="none" d="M611 1050C604 1070 600 1090 596 1110C597 1088 599 1070 603 1050Z" />
      <path {...line} d={shape} />
    </g>
  )
}

/** The arm that shows, points and waves. It turns at the shoulder, about 650 550. */
function OpenArm() {
  const shape =
    'M640 492L672 490C720 466 766 453 803 438C800 410 818 394 824 380C826 362 815 354 820 344C830 326 862 334 866 362C868 376 863 386 864 394C904 401 950 394 980 392C995 391 1002 399 1002 407C1022 406 1023 432 1002 438C1006 455 990 461 978 467C930 491 890 506 850 505C800 560 740 622 672 622L640 620Z'
  return (
    <g data-part="open-arm">
      <path fill={SKIN} stroke="none" d={shape} />
      <path fill={SKIN_SHADE} stroke="none" d="M640 582C720 602 790 542 840 500C900 498 950 474 1002 446C1002 458 990 461 978 467C930 491 890 506 850 505C800 560 740 622 672 622L640 620Z" />
      <path {...line} d={shape} />
      <path {...line} strokeWidth="4.5" stroke={RED_LINE} d="M922 412C930 420 936 434 938 447M931 422C955 418 980 410 1002 407M938 447C962 442 986 428 1002 438" />
      <path fill={RED_LINE} stroke="none" d="M832 462C848 432 884 430 913 453C884 436 852 438 832 462Z" />
    </g>
  )
}

function Shirt() {
  return (
    <g data-part="shirt">
      <path fill={SHIRT} stroke="none" d="M240 442L312 437L400 440L475 512L474 424L556 450L606 560L632 770L641 846C604 870 560 884 516 890L507 828L484 890C400 894 318 872 256 842L283 680L274 602L240 600Z" />
      <path fill={SHIRT_SHADE} stroke="none" d="M274 602C300 590 322 560 332 545C314 600 312 660 318 700C324 760 316 800 298 858L256 842L283 680ZM516 480C548 580 552 690 560 766C562 778 568 782 580 782L634 780L632 760L570 760L550 540Z" />
      <path fill="#8a6440" stroke="none" d="M301 683C332 690 354 708 374 732C350 714 326 698 301 683Z" />
      <path {...line} strokeWidth="4" stroke="#7a5432" d="M552 546L514 548C520 580 526 610 532 626C538 638 550 641 562 641" />
      <path {...line} d="M274 602L283 680L256 842M632 768L641 846C604 870 560 884 516 890L507 828L484 890C400 894 318 872 256 842" />
      <path {...line} strokeWidth="6" d="M475 512C505 590 514 680 512 750C511 785 507 810 507 828" />

      {/* The neck, then the collar over it */}
      <path fill={SKIN} stroke="none" d="M330 415L475 512L480 420Z" />
      <path fill={SKIN_SHADE} stroke="none" d="M330 415L396 459C424 462 450 460 478 452L480 420Z" />
      <path fill={SHIRT} stroke="none" d="M322 410L309 436C338 460 356 486 377 508C388 488 398 472 410 476L475 512L345 424Z" />
      <path fill={SHIRT_SHADE} stroke="none" d="M377 508C388 488 398 472 410 476C418 478 428 484 437 492C414 480 400 480 377 508ZM309 436L318 420L388 456C360 452 336 450 324 448Z" />
      <path {...line} d="M322 410L309 436C338 460 356 486 377 508C388 488 398 472 410 476C414 477 418 479 421 482M334 418L475 512C480 484 478 454 470 430" />
      <path fill={SHIRT_SHADE} stroke="none" d="M488 498C492 478 496 468 500 467L530 486L532 500C516 484 504 474 488 498Z" />
      <path {...line} strokeWidth="6" d="M488 498C492 478 496 468 500 467C508 470 518 478 528 485" />
    </g>
  )
}

function OpenSleeve() {
  const shape = 'M548 446C590 464 630 474 660 480C666 482 666 488 666 494C670 540 660 594 645 627C641 633 634 629 630 628L590 540Z'
  return (
    <g data-part="open-sleeve">
      <path fill={SHIRT} stroke="none" d={shape} />
      <path fill={SHIRT_SHADE} stroke="none" d="M598 540C616 570 638 576 663 578C658 600 652 614 645 627L630 628Z" />
      <path {...line} d={shape} />
    </g>
  )
}

function Towel() {
  const shape =
    'M482 427C512 425 540 440 556 456C598 508 622 590 638 644L664 750C666 760 660 764 650 765C620 772 592 770 571 766C569 690 563 600 548 540C536 490 516 446 482 427Z'
  return (
    <g data-part="towel">
      <path fill={CLOTH} stroke="none" d={shape} />
      <path fill={GOLD} stroke="none" d="M512 433C560 470 590 550 608 640C616 690 621 720 624 762L638 760C632 700 620 640 608 590C592 530 562 464 524 435Z" />
      <path fill={GOLD} stroke="none" d="M569 700C596 692 620 698 652 698L658 726C630 726 600 718 570 726Z" />
      <path fill={GOLD_SHADE} stroke="none" d="M617 696L630 697L635 725L621 722Z" />
      <path fill={CLOTH_INSIDE} strokeWidth="5" d="M573 764C610 764 636 756 662 751C652 768 604 772 573 764Z" />
      <path {...line} d={shape} />
    </g>
  )
}

/** The arm resting on his hip. */
function HipArm() {
  const arm = 'M108 540C76 566 56 596 55 628C58 690 110 748 184 774C214 768 246 730 246 692C238 676 230 664 216 642L230 610C214 564 166 530 122 536Z'
  const fist = 'M250 699C290 694 318 716 318 752C318 790 296 834 246 837C216 836 196 822 197 804C198 796 206 794 198 782Z'
  return (
    <g data-part="hip-arm">
      <path fill={SKIN} d={fist} />
      <path fill={SKIN_SHADE} stroke="none" d="M202 782C228 800 262 820 302 806C288 826 268 834 246 834C218 833 199 821 200 804Z" />
      <path fill={INK} stroke="none" d="M200 784C214 798 232 810 253 816C230 818 210 806 198 790ZM226 811C224 815 226 819 229 821L231 812Z" />
      <path {...line} d={fist} />

      <path fill={SKIN} d={arm} />
      <path fill={SKIN_SHADE} stroke="none" d="M59 640C76 700 130 746 200 754L184 771C112 746 62 696 59 640ZM118 540C164 548 206 580 206 618L217 638L232 620C220 560 160 530 118 540Z" />
      <path {...line} d={arm} />
      <path fill={INK} stroke="none" d="M176 606C198 612 212 626 220 642L213 644C204 630 194 618 176 606Z" />
      <path fill="#35302c" d="M245 685C255 686 258 696 258 706C252 744 222 782 190 784C181 784 177 777 176 772C206 772 246 730 245 685Z" />

    </g>
  )
}

function HipSleeve() {
  return (
    <g data-part="hip-sleeve">
      <path fill={SHIRT} stroke="none" d="M104 543C104 530 110 526 122 518L200 466C226 448 248 441 268 440L334 545L276 602L238 638C232 644 224 643 216 641C230 634 230 612 222 596C198 558 160 534 122 534C114 536 108 540 104 543Z" />
      <path fill={SHIRT_SHADE} stroke="none" d="M230 610C268 598 304 572 334 545L276 602L238 638L220 641C230 632 232 622 230 610ZM255 445C286 446 306 464 315 490C300 468 282 452 255 445Z" />
      <path {...line} d="M312 437C270 436 240 444 200 466L118 521C104 530 104 538 104 543C120 531 140 532 160 540C200 558 230 598 230 630C229 636 222 640 216 641C224 645 232 643 238 638L276 603" />
      <path fill={INK} stroke="none" d="M272 600C298 582 318 564 334 544C322 570 300 592 278 607Z" />
    </g>
  )
}

/** The same arm raised, with the hand cupped behind his ear. Shown only while he listens. */
function EarArm() {
  const upper = 'M108 540C62 564 44 608 60 640C88 678 168 668 216 642L230 610C214 564 166 530 122 536Z'
  const hand = 'M134 440C126 398 144 350 174 329C190 319 204 331 198 348C190 368 196 382 212 388C226 394 224 412 211 418L206 458Z'
  const forearm = 'M58 628C52 590 98 484 136 430L208 454C192 522 152 622 114 652C90 664 62 654 58 628Z'
  return (
    <g data-part="ear-arm">
      <path fill={SKIN} d={upper} />
      <path fill={SKIN_SHADE} stroke="none" d="M124 652C160 654 190 650 214 638L228 610C216 570 180 546 150 540C190 570 180 620 124 652Z" />
      <path fill={SKIN} d={hand} />
      <path {...line} strokeWidth="4.5" stroke={RED_LINE} d="M160 372C156 388 156 402 162 416M178 366C174 382 176 398 184 410" />
      <path fill={SKIN} stroke="none" d={forearm} />
      <path fill={SKIN_SHADE} stroke="none" d="M208 454C192 522 152 622 114 652C98 660 80 658 68 648C120 630 164 530 184 446Z" />
      <path {...line} d={forearm} />
      <path fill="#35302c" d="M132 424C156 428 184 438 212 452C216 460 212 470 206 472C182 460 152 450 126 446C122 438 126 426 132 424Z" />
    </g>
  )
}

function Turban() {
  const shape =
    'M208 122C232 58 294 17 366 17C416 17 458 40 484 76C520 96 538 132 536 160C535 184 526 202 514 218C504 168 462 130 408 130C346 130 300 172 265 230C242 268 230 318 228 361C180 356 144 316 144 274C146 220 176 162 208 122Z'
  return (
    <g data-part="turban">
      <path fill={RED} stroke="none" d={shape} />
      <path fill={RED_SHADE} stroke="none" d="M147 240C158 262 172 270 188 273C190 310 200 338 222 358C180 350 146 318 146 274ZM208 262C212 274 213 280 214 284C230 260 246 246 263 233C242 268 230 318 228 358C202 336 198 300 208 262ZM352 136C410 108 470 126 500 158C512 172 524 176 535 166C534 186 526 204 514 217C504 168 462 130 408 130C386 130 368 133 352 136Z" />
      <path {...line} strokeWidth="5" stroke={RED_LINE} d="M208 122C256 70 330 48 386 50C424 52 458 62 484 76M224 356C188 318 194 256 218 208C252 138 322 88 396 88C450 88 500 116 518 170M250 168C284 138 340 118 400 126" />
      <path {...line} d={shape} />
    </g>
  )
}

function Face() {
  return (
    <g data-part="face">
      <path fill={SKIN} stroke="none" d="M302 390C326 420 368 434 412 434C494 434 556 378 556 312C556 282 540 258 515 247L500 150L400 110L270 210L235 340Z" />
      <path fill={SKIN_SHADE} stroke="none" d="M302 390C326 420 368 434 412 434C440 434 470 426 490 414C430 430 356 424 302 390ZM262 236C300 170 346 128 408 130C370 142 328 160 306 190C288 214 278 236 274 250Z" />
      <path {...line} d="M302 390C326 420 368 434 412 434C494 434 556 378 556 312C556 282 540 258 515 247" />
      <path fill={HAIR} d="M456 134C480 146 500 170 512 214L517 248C508 236 506 222 498 196C490 172 474 154 456 134Z" strokeWidth="4" />
      <path fill={HAIR} stroke="none" d="M262 228C284 252 289 274 286 300C290 318 303 326 302 342C298 353 288 351 280 342L262 360L228 350C228 300 242 258 262 228Z" />

      <g data-part="forehead" stroke="none">
        <path fill="#fff" d="M342 166C340 158 352 152 366 148C388 142 408 140 420 142C427 144 427 151 420 152C396 154 366 162 352 172C346 176 342 172 342 166ZM346 180C366 170 390 160 434 157L430 173C404 173 380 183 360 191Z" />
        <circle cx="394" cy="167" r="12.5" fill="#b3201a" />
        <circle cx="394" cy="167" r="8" fill={GOLD} />
      </g>

      <g data-part="eyes" stroke="none">
        <ellipse cx="357" cy="259" rx="28" ry="32" fill="#fff" transform="rotate(-10 357 259)" />
        <ellipse cx="464" cy="229" rx="22" ry="29" fill="#fff" transform="rotate(-10 464 229)" />
        <g data-part="pupils">
          <ellipse cx="351" cy="268" rx="17" ry="22" fill="#12100e" transform="rotate(-8 351 268)" />
          <ellipse cx="456" cy="237" rx="15" ry="20" fill="#12100e" transform="rotate(-8 456 237)" />
          <circle cx="354" cy="258" r="5.5" fill="#fff" />
          <circle cx="459" cy="228" r="5" fill="#fff" />
        </g>
        <path {...line} strokeWidth="5" d="M344 288C322 270 322 230 352 227C364 226 375 233 382 244M446 246C434 226 442 200 460 200C471 200 479 208 484 219" />
      </g>

      <path data-part="eyes-shut" {...line} strokeWidth="7" d="M332 262Q356 282 382 261M444 235Q465 250 485 229" />
      <path data-part="eyes-happy" {...line} strokeWidth="8" d="M332 272Q353 234 382 264M445 241Q461 206 485 232" />

      <g data-part="eyebrows" fill={HAIR} stroke="none">
        <path data-part="eyebrow-left" d="M306 237C297 212 312 183 340 182C352 182 361 192 360 198C338 198 318 212 308 237Z" />
        <path data-part="eyebrow-right" d="M429 176C428 158 444 149 456 152C470 156 479 168 478 181C464 170 448 168 432 176Z" />
      </g>

      <g data-part="mouth">
        <path fill="#3b1414" strokeWidth="6" d="M374 342C390 372 412 390 440 390C470 388 486 352 494 314L456 314C446 332 410 342 374 342Z" />
        <path fill="#e05a60" stroke="none" d="M396 371C412 360 440 364 462 379C456 387 446 387 438 387C420 387 406 380 396 371Z" />
        <path fill="#fff" stroke="none" d="M382 342L460 312L490 314C476 338 440 352 388 349Z" />
      </g>
      <path data-part="mouth-smile" {...line} strokeWidth="7" d="M390 362C424 382 466 368 484 338" />
      <path data-part="mouth-flat" {...line} strokeWidth="7" d="M420 368C436 368 452 362 464 352" />
      <path data-part="mouth-sad" {...line} strokeWidth="7" d="M398 384C416 362 448 354 474 364" />
      <path fill="#a34e22" stroke="none" d="M435 402C450 407 462 403 471 395C464 409 448 412 435 402Z" />

      <path data-part="moustache" fill={HAIR} stroke="none" d="M408 296C376 300 352 326 346 325C342 323 343 317 338 318C331 324 335 341 350 346C372 352 420 347 436 335C446 328 450 320 456 316C476 322 510 319 524 306C534 296 532 276 524 274C517 275 524 282 516 284C502 286 490 275 476 277C472 292 440 298 408 296Z" />

      <g data-part="nose">
        <path fill={SKIN} stroke="none" d="M436 254C452 248 482 254 480 278C478 290 462 298 440 299C426 300 414 298 410 285C414 268 424 258 436 254Z" />
        <path fill={SKIN_SHADE} stroke="none" d="M414 292C440 294 468 288 477 266C484 288 464 298 440 299C428 300 418 298 414 292Z" />
        <path {...line} strokeWidth="5" d="M436 254C452 248 482 254 480 278C478 290 462 298 440 299C426 300 412 298 410 284" />
      </g>
    </g>
  )
}

function Ear() {
  return (
    <g data-part="ear">
      <path fill={SKIN} stroke="none" d="M302 392C298 404 282 406 268 404C240 400 226 380 227 358C229 338 246 330 264 334C280 338 288 348 304 351Z" />
      <path fill={SKIN_SHADE} stroke="none" d="M248 356C262 352 276 362 279 368C266 366 270 380 284 383C262 388 248 374 248 356Z" />
      <path {...line} d="M302 390C298 404 282 406 268 404C240 400 226 380 227 358C229 338 246 330 264 334C274 336 281 342 288 347" />
      <path {...line} strokeWidth="4.5" d="M241 361C250 346 274 354 284 372M286 382C274 384 264 372 274 363" />
    </g>
  )
}

/** The turban's loose ends and the hair behind his neck. */
function BehindHead() {
  return (
    <g data-part="behind-head">
      <path fill={RED} d="M112 148C122 108 140 90 168 91C190 92 202 104 208 122L200 160L178 184Z" />
      <path fill={RED} d="M112 149C86 158 60 180 59 214C58 232 66 242 75 250C76 264 78 287 91 287C104 287 110 268 124 254C134 244 144 240 160 238L182 178C172 156 140 140 112 149Z" />
      <path fill={RED_SHADE} stroke="none" d="M156 236C140 240 124 250 106 270C114 240 140 218 172 200ZM156 121C178 132 190 146 194 160L180 172C180 150 172 134 156 121Z" />
      <path fill={RED_LINE} stroke="none" d="M98 207C116 188 142 186 172 192L170 197C142 192 118 194 98 207ZM156 120C174 132 183 146 184 164L179 166C178 148 170 132 156 120Z" />
      <path fill={HAIR} d="M246 400C246 420 254 434 264 437L308 437L322 412L300 385Z" />
      <path fill={RED} d="M252 402C246 424 222 436 198 437C180 436 175 424 180 414C188 396 204 384 230 379Z" />
      <path fill={RED_SHADE} stroke="none" d="M248 408C240 424 220 432 200 433C214 424 218 412 214 408L228 383Z" />
    </g>
  )
}

/** Shown only while he thinks. */
function Thought() {
  return (
    <g data-part="thought" fill="#fff" strokeWidth="7">
      <circle cx="592" cy="150" r="13" />
      <circle cx="640" cy="104" r="20" />
      <circle cx="712" cy="52" r="30" />
    </g>
  )
}

/** The whole of him, in the picture's own coordinates. The page's CSS moves the pieces: see nanban.css.
    `arm` takes the place of the arm that points, for when he is busy with something. */
export function NanbanDrawing({ view, arm }: { view: string; arm?: ReactNode }) {
  return (
    <svg viewBox={view} aria-hidden="true">
      <g transform="translate(-40 0)" stroke={INK} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round">
        <g data-part="all">
          <Feet />
          <Veshti />
          <g data-part="upper">
            {!arm && <OpenArm />}
            <Shirt />
            {arm ?? <OpenSleeve />}
            <Towel />
            <HipArm />
            <g data-part="head">
              <BehindHead />
              <Face />
              <Turban />
              <Ear />
            </g>
            <EarArm />
            <HipSleeve />
            <Thought />
          </g>
        </g>
      </g>
    </svg>
  )
}
