/* Tech Pack - what each kind of garment is made of: its measuring points, seams, materials and starter sizes.
   All lengths are inches. "g" is the grade: how much the number grows from one size to the next. */
(function () {
  'use strict';
  var TP = window.TP = window.TP || {};

  /* Stitch names in plain words. Numbers are the ISO 4915 / ASTM D6193 stitch classes factories use. */
  TP.STITCHES = [
    { id: '301', n: '301 Lockstitch', plain: 'Plain straight stitch, one needle. Looks the same on both sides.' },
    { id: '401', n: '401 Chainstitch', plain: 'Straight on top, a chain of loops underneath. Stretches a little.' },
    { id: '406', n: '406 Coverstitch, 2 needle', plain: 'The classic hem stitch: two rows on top, loops underneath.' },
    { id: '407', n: '407 Coverstitch, 3 needle', plain: 'Three rows on top, loops underneath.' },
    { id: '504', n: '504 Overlock, 3 thread', plain: 'Serged edge. Trims and wraps the raw edge in one pass.' },
    { id: '514', n: '514 Overlock, 4 thread', plain: 'Serged seam with a second needle row. The usual T-shirt seam.' },
    { id: '516', n: '516 Safety stitch, 5 thread', plain: 'Overlock plus a chainstitch beside it. Strong, used on fleece and pants.' },
    { id: '602', n: '602 Coverstitch, top and bottom, 2 needle', plain: 'Covered on both faces. Flat, used for binding and topstitch.' },
    { id: '605', n: '605 Coverstitch, top and bottom, 3 needle', plain: 'Three needles, covered on both faces.' },
    { id: '607', n: '607 Flatlock, 4 needle', plain: 'Fabric edges butt together and lie flat. Sportswear seams.' },
    { id: '304', n: '304 Zigzag', plain: 'Zigzag lockstitch. Elastic, used on elastics and trims.' },
    { id: 'bartack', n: 'Bartack', plain: 'A short dense bar of stitches that locks a stress point.' },
    { id: 'knit', n: 'Knit in (no seam)', plain: 'Made in one piece on the knitting machine. Nothing to sew here.' },
    { id: 'none', n: 'None', plain: 'No stitching here.' }
  ];

  var TOP_HOW = {
    body_length: 'From the high point of the shoulder (where the shoulder seam meets the collar) straight down to the bottom edge.',
    chest: 'Lay it flat. Measure straight across, edge to edge, 1 inch below the armhole.',
    bottom: 'Straight across the bottom edge, edge to edge, lying flat and not stretched.',
    shoulder: 'Straight across the back, from one shoulder seam point to the other.',
    shoulder_drop: 'How far the outer shoulder point sits below the high point of the shoulder.',
    sleeve: 'Along the top fold of the sleeve, from the shoulder seam to the end of the sleeve.',
    sleeve_cb: 'From the center of the back neck, across the shoulder, down to the end of the sleeve.',
    sleeve_open: 'Straight across the end of the sleeve, edge to edge, lying flat.',
    bicep: 'Straight across the sleeve, 1 inch below the armhole, at a right angle to the sleeve fold.',
    armhole: 'Straight line from the shoulder seam point down to the underarm point.',
    neck_width: 'Straight across the neck opening, from collar seam to collar seam at the shoulders.',
    front_drop: 'From a straight line between the two high shoulder points, down to the collar seam at center front.',
    back_drop: 'From a straight line between the two high shoulder points, down to the collar seam at center back.',
    collar_h: 'Height of the rib collar, from its seam to its free edge.',
    sleeve_hem: 'Depth of the turned sleeve hem, from the edge to the stitch line.',
    bottom_hem: 'Depth of the turned bottom hem, from the edge to the stitch line.',
    cuff_h: 'Height of the rib cuff, from its seam to its edge.',
    cuff_w: 'Straight across the cuff, lying flat and not stretched.',
    hem_rib_h: 'Height of the rib waistband at the bottom, from its seam to its edge.',
    hood_h: 'Hood laid flat on its side. From the neck seam at the shoulder straight up to the top of the hood.',
    hood_w: 'Hood laid flat on its side. Straight across at the widest point, front edge to back fold.',
    pocket_w: 'Pouch pocket, straight across its bottom edge.',
    pocket_h: 'Pouch pocket, from its top edge to its bottom edge.'
  };
  var BOT_HOW = {
    waist: 'Straight across the top of the waistband, lying flat and relaxed.',
    waist_ext: 'Straight across the waistband, pulled out until the elastic is fully stretched.',
    hip: 'Straight across, edge to edge, about 3 inches above the crotch seam.',
    front_rise: 'From the crotch seam up to the top of the waistband, along the front.',
    back_rise: 'From the crotch seam up to the top of the waistband, along the back.',
    thigh: 'Straight across one leg, 1 inch below the crotch seam.',
    knee: 'Straight across one leg, halfway down the inseam.',
    leg_open: 'Straight across the bottom of one leg, lying flat and relaxed.',
    inseam: 'Along the inside leg seam, from the crotch seam to the bottom edge.',
    outseam: 'Along the outside of the leg, from the top of the waistband to the bottom edge.',
    waistband_h: 'Height of the waistband.',
    cuff_h: 'Height of the rib cuff at the ankle.',
    hem_h: 'Depth of the turned leg hem, from the edge to the stitch line.'
  };

  function P(k, n, tol, g, how, opt) { return { k: k, n: n, tol: tol, g: g, how: how, opt: !!opt }; }

  var TEE_POMS = [
    P('body_length', 'Body length', 0.5, 1, TOP_HOW.body_length),
    P('chest', 'Chest width', 0.5, 2, TOP_HOW.chest),
    P('bottom', 'Bottom width', 0.5, 2, TOP_HOW.bottom),
    P('shoulder', 'Shoulder width', 0.375, 1, TOP_HOW.shoulder),
    P('shoulder_drop', 'Shoulder drop', 0.25, 0, TOP_HOW.shoulder_drop),
    P('sleeve', 'Sleeve length', 0.375, 0.375, TOP_HOW.sleeve),
    P('sleeve_cb', 'Sleeve length from center back', 0.5, 1, TOP_HOW.sleeve_cb, true),
    P('sleeve_open', 'Sleeve opening', 0.25, 0.375, TOP_HOW.sleeve_open),
    P('armhole', 'Armhole, straight', 0.375, 0.5, TOP_HOW.armhole),
    P('neck_width', 'Neck width', 0.25, 0.25, TOP_HOW.neck_width),
    P('front_drop', 'Front neck drop', 0.25, 0.125, TOP_HOW.front_drop),
    P('back_drop', 'Back neck drop', 0.125, 0, TOP_HOW.back_drop),
    P('collar_h', 'Collar height', 0.125, 0, TOP_HOW.collar_h),
    P('sleeve_hem', 'Sleeve hem', 0.125, 0, TOP_HOW.sleeve_hem),
    P('bottom_hem', 'Bottom hem', 0.125, 0, TOP_HOW.bottom_hem)
  ];
  var LS_POMS = [
    P('body_length', 'Body length', 0.5, 1, TOP_HOW.body_length),
    P('chest', 'Chest width', 0.5, 2, TOP_HOW.chest),
    P('bottom', 'Bottom width', 0.5, 2, TOP_HOW.bottom),
    P('shoulder', 'Shoulder width', 0.375, 1, TOP_HOW.shoulder),
    P('shoulder_drop', 'Shoulder drop', 0.25, 0, TOP_HOW.shoulder_drop),
    P('sleeve', 'Sleeve length', 0.5, 0.5, TOP_HOW.sleeve),
    P('sleeve_cb', 'Sleeve length from center back', 0.5, 1, TOP_HOW.sleeve_cb, true),
    P('bicep', 'Sleeve width at bicep', 0.25, 0.375, TOP_HOW.bicep),
    P('armhole', 'Armhole, straight', 0.375, 0.5, TOP_HOW.armhole),
    P('cuff_w', 'Cuff width', 0.25, 0.125, TOP_HOW.cuff_w),
    P('cuff_h', 'Cuff height', 0.125, 0, TOP_HOW.cuff_h),
    P('neck_width', 'Neck width', 0.25, 0.25, TOP_HOW.neck_width),
    P('front_drop', 'Front neck drop', 0.25, 0.125, TOP_HOW.front_drop),
    P('back_drop', 'Back neck drop', 0.125, 0, TOP_HOW.back_drop),
    P('collar_h', 'Collar height', 0.125, 0, TOP_HOW.collar_h),
    P('bottom_hem', 'Bottom hem', 0.125, 0, TOP_HOW.bottom_hem)
  ];
  var HOOD_POMS = [
    P('body_length', 'Body length, with rib', 0.5, 1, TOP_HOW.body_length),
    P('chest', 'Chest width', 0.5, 2, TOP_HOW.chest),
    P('bottom', 'Bottom rib width', 0.5, 2, TOP_HOW.bottom),
    P('shoulder', 'Shoulder width', 0.375, 1, TOP_HOW.shoulder),
    P('shoulder_drop', 'Shoulder drop', 0.25, 0, TOP_HOW.shoulder_drop),
    P('sleeve', 'Sleeve length, with cuff', 0.5, 0.5, TOP_HOW.sleeve),
    P('sleeve_cb', 'Sleeve length from center back', 0.5, 1, TOP_HOW.sleeve_cb, true),
    P('bicep', 'Sleeve width at bicep', 0.25, 0.375, TOP_HOW.bicep),
    P('armhole', 'Armhole, straight', 0.375, 0.5, TOP_HOW.armhole),
    P('cuff_w', 'Cuff width', 0.25, 0.125, TOP_HOW.cuff_w),
    P('cuff_h', 'Cuff height', 0.125, 0, TOP_HOW.cuff_h),
    P('hem_rib_h', 'Bottom rib height', 0.125, 0, TOP_HOW.hem_rib_h),
    P('neck_width', 'Neck width', 0.25, 0.25, TOP_HOW.neck_width),
    P('front_drop', 'Front neck drop', 0.25, 0.125, TOP_HOW.front_drop),
    P('hood_h', 'Hood height', 0.375, 0.25, TOP_HOW.hood_h),
    P('hood_w', 'Hood width', 0.375, 0.25, TOP_HOW.hood_w),
    P('pocket_w', 'Pocket width', 0.25, 0.5, TOP_HOW.pocket_w),
    P('pocket_h', 'Pocket height', 0.25, 0.25, TOP_HOW.pocket_h)
  ];
  var CREW_POMS = [
    P('body_length', 'Body length, with rib', 0.5, 1, TOP_HOW.body_length),
    P('chest', 'Chest width', 0.5, 2, TOP_HOW.chest),
    P('bottom', 'Bottom rib width', 0.5, 2, TOP_HOW.bottom),
    P('shoulder', 'Shoulder width', 0.375, 1, TOP_HOW.shoulder),
    P('shoulder_drop', 'Shoulder drop', 0.25, 0, TOP_HOW.shoulder_drop),
    P('sleeve', 'Sleeve length, with cuff', 0.5, 0.5, TOP_HOW.sleeve),
    P('sleeve_cb', 'Sleeve length from center back', 0.5, 1, TOP_HOW.sleeve_cb, true),
    P('bicep', 'Sleeve width at bicep', 0.25, 0.375, TOP_HOW.bicep),
    P('armhole', 'Armhole, straight', 0.375, 0.5, TOP_HOW.armhole),
    P('cuff_w', 'Cuff width', 0.25, 0.125, TOP_HOW.cuff_w),
    P('cuff_h', 'Cuff height', 0.125, 0, TOP_HOW.cuff_h),
    P('hem_rib_h', 'Bottom rib height', 0.125, 0, TOP_HOW.hem_rib_h),
    P('neck_width', 'Neck width', 0.25, 0.25, TOP_HOW.neck_width),
    P('front_drop', 'Front neck drop', 0.25, 0.125, TOP_HOW.front_drop),
    P('back_drop', 'Back neck drop', 0.125, 0, TOP_HOW.back_drop),
    P('collar_h', 'Collar height', 0.125, 0, TOP_HOW.collar_h)
  ];
  var PANT_POMS = [
    P('waist', 'Waist, relaxed', 0.5, 1, BOT_HOW.waist),
    P('waist_ext', 'Waist, stretched', 0.5, 1, BOT_HOW.waist_ext),
    P('hip', 'Hip', 0.5, 1, BOT_HOW.hip),
    P('front_rise', 'Front rise', 0.375, 0.375, BOT_HOW.front_rise),
    P('back_rise', 'Back rise', 0.375, 0.375, BOT_HOW.back_rise),
    P('thigh', 'Thigh', 0.375, 0.5, BOT_HOW.thigh),
    P('knee', 'Knee', 0.25, 0.25, BOT_HOW.knee),
    P('leg_open', 'Leg opening', 0.25, 0.125, BOT_HOW.leg_open),
    P('inseam', 'Inseam', 0.5, 0.25, BOT_HOW.inseam),
    P('outseam', 'Outseam', 0.5, 0.5, BOT_HOW.outseam),
    P('waistband_h', 'Waistband height', 0.125, 0, BOT_HOW.waistband_h),
    P('cuff_h', 'Ankle cuff height', 0.125, 0, BOT_HOW.cuff_h)
  ];
  var SHORT_POMS = [
    P('waist', 'Waist, relaxed', 0.5, 1, BOT_HOW.waist),
    P('waist_ext', 'Waist, stretched', 0.5, 1, BOT_HOW.waist_ext),
    P('hip', 'Hip', 0.5, 1, BOT_HOW.hip),
    P('front_rise', 'Front rise', 0.375, 0.375, BOT_HOW.front_rise),
    P('back_rise', 'Back rise', 0.375, 0.375, BOT_HOW.back_rise),
    P('thigh', 'Thigh', 0.375, 0.5, BOT_HOW.thigh),
    P('leg_open', 'Leg opening', 0.375, 0.5, BOT_HOW.leg_open),
    P('inseam', 'Inseam', 0.375, 0, BOT_HOW.inseam),
    P('outseam', 'Outseam', 0.5, 0.5, BOT_HOW.outseam),
    P('waistband_h', 'Waistband height', 0.125, 0, BOT_HOW.waistband_h),
    P('hem_h', 'Leg hem', 0.125, 0, BOT_HOW.hem_h)
  ];
  var CAP_POMS = [
    P('crown_height', 'Crown height', 0.125, 0, 'Front of the cap, from the seam where the visor joins straight up to the top button.'),
    P('visor_length', 'Visor length', 0.125, 0, 'Center of the visor, from the seam at the crown out to the front edge.'),
    P('visor_width', 'Visor width', 0.125, 0, 'Straight across the visor at its widest point, where it meets the crown.'),
    P('circ_min', 'Fits head from', 0.25, 0, 'Inside sweatband, all the way around, with the closure at its smallest.'),
    P('circ_max', 'Fits head up to', 0.25, 0, 'Inside sweatband, all the way around, with the closure at its largest.'),
    P('sweatband_h', 'Sweatband height', 0.125, 0, 'Height of the inside sweatband.')
  ];
  var BEANIE_POMS = [
    P('beanie_length', 'Length, uncuffed', 0.25, 0, 'Lay it flat with the cuff unfolded. From the bottom edge to the top.'),
    P('beanie_width', 'Width, flat', 0.25, 0, 'Lay it flat and relaxed. Straight across the opening, edge to edge.'),
    P('cuff_h', 'Cuff height', 0.25, 0, 'Height of the folded cuff.')
  ];
  var BANDANA_POMS = [
    P('width', 'Width', 0.25, 0, 'Edge to edge across, lying flat.'),
    P('height', 'Height', 0.25, 0, 'Edge to edge top to bottom, lying flat.'),
    P('hem', 'Edge hem', 0.0625, 0, 'Width of the stitched edge.')
  ];

  function seam(part, stitch, spi, sa, note) { return { part: part, stitch: stitch, spi: spi, sa: sa, thread: '', note: note || '' }; }
  var TEE_SEAMS = [
    seam('Shoulder seams', '514', 12, 0.375, 'Tape shoulder to shoulder'),
    seam('Collar attach', '504', 12, 0.25, 'Rib collar, seam at center back'),
    seam('Collar topstitch', '406', 12, null, 'Stitched down onto the body'),
    seam('Back neck tape', '301', 10, null, 'Covers the collar seam inside'),
    seam('Sleeve set (armhole)', '514', 12, 0.375, ''),
    seam('Side seams', '514', 12, 0.375, 'Or tubular body with no side seam'),
    seam('Sleeve hem', '406', 12, null, 'Two-needle, 1/4 inch between rows'),
    seam('Bottom hem', '406', 12, null, 'Two-needle, 1/4 inch between rows'),
    seam('Label attach', '301', 10, null, 'Center back neck')
  ];
  var FLEECE_SEAMS = [
    seam('Shoulder seams', '514', 10, 0.375, 'Tape shoulder to shoulder'),
    seam('Sleeve set (armhole)', '514', 10, 0.375, 'Topstitch optional'),
    seam('Side seams', '514', 10, 0.375, ''),
    seam('Cuff attach', '514', 10, 0.375, '1x1 rib with spandex'),
    seam('Bottom rib attach', '514', 10, 0.375, '1x1 rib with spandex'),
    seam('Neck or hood attach', '514', 10, 0.375, ''),
    seam('Neck seam cover', '406', 10, null, 'Coverstitch over the neck seam'),
    seam('Pocket attach', '301', 10, null, 'Bartack the pocket openings'),
    seam('Hood edge hem', '406', 10, null, 'Carries the drawcord'),
    seam('Label attach', '301', 10, null, 'Center back neck')
  ];
  var PANT_SEAMS = [
    seam('Side seams (outseam)', '516', 10, 0.375, ''),
    seam('Inseam', '516', 10, 0.375, ''),
    seam('Front and back rise', '516', 10, 0.375, 'Stress seam: use the 5 thread safety stitch'),
    seam('Waistband attach', '514', 10, 0.375, 'Elastic inside, encased'),
    seam('Waistband rows', '401', 10, null, 'Two rows through the elastic'),
    seam('Pocket bags', '504', 10, 0.25, ''),
    seam('Pocket openings', '301', 10, null, 'Bartack top and bottom'),
    seam('Ankle cuff or hem', '514', 10, 0.375, 'Rib cuff, or 406 coverstitch hem on open leg'),
    seam('Label attach', '301', 10, null, 'Center back waistband')
  ];
  var CAP_SEAMS = [
    seam('Panel joins', '301', 9, 0.25, 'Seams taped inside'),
    seam('Visor attach', '301', 9, 0.375, ''),
    seam('Visor rows', '301', 9, null, 'Rows of stitching across the visor (6 or 8 is usual)'),
    seam('Sweatband attach', '301', 9, null, ''),
    seam('Eyelets', '304', null, null, 'Sewn eyelets, one per panel'),
    seam('Closure attach', '301', 9, null, 'Bartack the strap ends')
  ];
  var BEANIE_SEAMS = [
    seam('Body', 'knit', null, null, 'Knit as a tube'),
    seam('Crown close', '504', 10, 0.25, 'Gathered or four-dart top'),
    seam('Label attach', '301', 9, null, 'On the cuff')
  ];
  var BANDANA_SEAMS = [
    seam('Edge finish', '504', 14, null, 'Rolled or narrow overlocked edge, or a 1/4 inch double-turned hem (301)')
  ];

  function bom(item, desc, spec) { return { item: item, desc: desc || '', spec: spec || '', color: '', supplier: '' }; }
  var TEE_BOM = [bom('Body fabric', '100% cotton jersey', ''), bom('Collar rib', '1x1 rib, cotton with spandex', ''),
    bom('Sewing thread', 'Polyester, matched to the body', 'Tex 27'), bom('Neck tape', 'Self fabric or twill tape', '3/8 in'),
    bom('Neck label', '', ''), bom('Care label', '', ''), bom('Hang tag', '', ''), bom('Polybag', 'Clear, with size sticker', '')];
  var FLEECE_BOM = [bom('Body fabric', 'Cotton fleece', ''), bom('Rib (cuffs, bottom)', '1x1 rib with spandex', ''),
    bom('Hood lining', 'Self fabric or jersey', ''), bom('Drawcord', 'Flat or round cord, with tips', ''),
    bom('Eyelets', 'Metal or sewn', ''), bom('Sewing thread', 'Polyester, matched to the body', 'Tex 40'),
    bom('Neck label', '', ''), bom('Care label', '', ''), bom('Hang tag', '', ''), bom('Polybag', 'Clear, with size sticker', '')];
  var PANT_BOM = [bom('Body fabric', 'Cotton fleece', ''), bom('Rib (cuffs)', '1x1 rib with spandex', ''),
    bom('Waist elastic', '', '1.5 in'), bom('Drawcord', 'Flat or round cord, with tips', ''), bom('Eyelets', 'Metal or sewn', ''),
    bom('Pocket bag fabric', 'Self fabric or jersey', ''), bom('Sewing thread', 'Polyester, matched to the body', 'Tex 40'),
    bom('Waist label', '', ''), bom('Care label', '', ''), bom('Hang tag', '', ''), bom('Polybag', 'Clear, with size sticker', '')];
  var CAP_BOM = [bom('Crown fabric', '', ''), bom('Front panel backing', 'Buckram, for a structured front', ''),
    bom('Visor board', 'Plastic insert', ''), bom('Undervisor fabric', '', ''), bom('Sweatband', 'Cotton twill', ''),
    bom('Seam tape', '', ''), bom('Top button', 'Covered in self fabric', ''), bom('Closure', 'Plastic snap, strap or fitted', ''),
    bom('Sewing thread', 'Polyester', 'Tex 40'), bom('Inside label', '', '')];
  var BEANIE_BOM = [bom('Yarn', '100% acrylic', ''), bom('Label', 'Woven patch on the cuff', '')];
  var BANDANA_BOM = [bom('Fabric', '100% cotton', ''), bom('Sewing thread', 'Polyester, matched', ''), bom('Label', '', ''), bom('Polybag', '', '')];

  var STD_SIZES = ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL'];

  TP.GARMENTS = {
    tee: { name: 'T-shirt', plural: 'T-shirts', views: ['FRONT', 'BACK'], poms: TEE_POMS, seams: TEE_SEAMS, bom: TEE_BOM, sizes: STD_SIZES, base: 'L',
      fits: {
        'Classic': { body_length: 30, chest: 22, bottom: 22, shoulder: 20, shoulder_drop: 1.75, sleeve: 8.75, sleeve_open: 7.75, armhole: 10.5, neck_width: 7.5, front_drop: 4, back_drop: 0.875, collar_h: 0.875, sleeve_hem: 1, bottom_hem: 1 },
        'Boxy oversized': { body_length: 28.5, chest: 25, bottom: 25, shoulder: 23, shoulder_drop: 1.5, sleeve: 9.5, sleeve_open: 9, armhole: 11, neck_width: 7.5, front_drop: 3.5, back_drop: 0.75, collar_h: 1, sleeve_hem: 1, bottom_hem: 1 },
        'Slim': { body_length: 29.5, chest: 20.5, bottom: 20, shoulder: 18.5, shoulder_drop: 1.75, sleeve: 8, sleeve_open: 7, armhole: 9.75, neck_width: 7.25, front_drop: 4.25, back_drop: 0.875, collar_h: 0.75, sleeve_hem: 0.75, bottom_hem: 0.875 }
      } },
    longsleeve: { name: 'Long sleeve tee', plural: 'Long sleeves', views: ['FRONT', 'BACK'], poms: LS_POMS, seams: TEE_SEAMS, bom: TEE_BOM, sizes: STD_SIZES, base: 'L',
      fits: {
        'Classic': { body_length: 30, chest: 22, bottom: 22, shoulder: 20, shoulder_drop: 1.75, sleeve: 25.5, bicep: 8.25, armhole: 10.5, cuff_w: 3.75, cuff_h: 2.5, neck_width: 7.5, front_drop: 4, back_drop: 0.875, collar_h: 0.875, bottom_hem: 1 },
        'Boxy oversized': { body_length: 28.5, chest: 25, bottom: 25, shoulder: 23, shoulder_drop: 1.5, sleeve: 24.5, bicep: 9.5, armhole: 11, cuff_w: 4, cuff_h: 2.5, neck_width: 7.5, front_drop: 3.5, back_drop: 0.75, collar_h: 1, bottom_hem: 1 }
      } },
    hoodie: { name: 'Hoodie', plural: 'Hoodies', views: ['FRONT', 'BACK'], poms: HOOD_POMS, seams: FLEECE_SEAMS, bom: FLEECE_BOM, sizes: STD_SIZES, base: 'L',
      fits: {
        'Classic': { body_length: 28, chest: 24, bottom: 20.5, shoulder: 22, shoulder_drop: 1.75, sleeve: 25, bicep: 9.5, armhole: 11.5, cuff_w: 3.75, cuff_h: 2.75, hem_rib_h: 2.75, neck_width: 8.5, front_drop: 4, hood_h: 14, hood_w: 10.5, pocket_w: 14, pocket_h: 8.5 },
        'Boxy oversized': { body_length: 27, chest: 27, bottom: 23, shoulder: 25.5, shoulder_drop: 1.5, sleeve: 23.5, bicep: 10.5, armhole: 12.5, cuff_w: 4.25, cuff_h: 3, hem_rib_h: 3, neck_width: 9, front_drop: 4, hood_h: 14.5, hood_w: 11, pocket_w: 15, pocket_h: 8.5 }
      } },
    ziphoodie: { name: 'Zip hoodie', plural: 'Zip hoodies', views: ['FRONT', 'BACK'], poms: HOOD_POMS, seams: FLEECE_SEAMS.concat([seam('Zipper set', '301', 10, 0.375, 'Full length, with a facing')]), bom: FLEECE_BOM.concat([bom('Zipper', 'Metal or coil, separating', '')]), sizes: STD_SIZES, base: 'L',
      fits: {
        'Classic': { body_length: 28, chest: 24, bottom: 20.5, shoulder: 22, shoulder_drop: 1.75, sleeve: 25, bicep: 9.5, armhole: 11.5, cuff_w: 3.75, cuff_h: 2.75, hem_rib_h: 2.75, neck_width: 8.5, front_drop: 4, hood_h: 14, hood_w: 10.5, pocket_w: 14, pocket_h: 8.5 }
      } },
    crewneck: { name: 'Crewneck sweatshirt', plural: 'Crewnecks', views: ['FRONT', 'BACK'], poms: CREW_POMS, seams: FLEECE_SEAMS, bom: FLEECE_BOM, sizes: STD_SIZES, base: 'L',
      fits: {
        'Classic': { body_length: 28, chest: 24, bottom: 20.5, shoulder: 22, shoulder_drop: 1.75, sleeve: 25, bicep: 9.5, armhole: 11.5, cuff_w: 3.75, cuff_h: 2.75, hem_rib_h: 2.75, neck_width: 8, front_drop: 3.75, back_drop: 1, collar_h: 1 },
        'Boxy oversized': { body_length: 27, chest: 27, bottom: 23, shoulder: 25.5, shoulder_drop: 1.5, sleeve: 23.5, bicep: 10.5, armhole: 12.5, cuff_w: 4.25, cuff_h: 3, hem_rib_h: 3, neck_width: 8.25, front_drop: 3.5, back_drop: 1, collar_h: 1.125 }
      } },
    pants: { name: 'Sweatpants', plural: 'Pants', views: ['FRONT', 'BACK'], poms: PANT_POMS, seams: PANT_SEAMS, bom: PANT_BOM, sizes: STD_SIZES, base: 'L',
      fits: {
        'Jogger, cuffed': { waist: 16, waist_ext: 21, hip: 22.5, front_rise: 12.5, back_rise: 16, thigh: 13, knee: 9.5, leg_open: 4.75, inseam: 29, outseam: 40.5, waistband_h: 2, cuff_h: 2.5 },
        'Straight, open leg': { waist: 16, waist_ext: 21, hip: 23, front_rise: 12.75, back_rise: 16.25, thigh: 13.5, knee: 10.5, leg_open: 8.5, inseam: 31, outseam: 42.75, waistband_h: 2, cuff_h: 0 }
      } },
    shorts: { name: 'Shorts', plural: 'Shorts', views: ['FRONT', 'BACK'], poms: SHORT_POMS, seams: PANT_SEAMS, bom: PANT_BOM, sizes: STD_SIZES, base: 'L',
      fits: {
        'Classic': { waist: 16, waist_ext: 21, hip: 22.5, front_rise: 12.5, back_rise: 16, thigh: 13.5, leg_open: 12, inseam: 7, outseam: 19, waistband_h: 2, hem_h: 1 }
      } },
    cap: { name: 'Cap', plural: 'Caps', views: ['SIDE', 'FRONT'], poms: CAP_POMS, seams: CAP_SEAMS, bom: CAP_BOM, sizes: ['OSFA'], base: 'OSFA',
      fits: {
        'Snapback, high crown': { crown_height: 4, visor_length: 2.875, visor_width: 7.25, circ_min: 21.625, circ_max: 23.625, sweatband_h: 1.125 },
        'Dad hat, low crown': { crown_height: 3.125, visor_length: 2.75, visor_width: 7, circ_min: 21.25, circ_max: 23.625, sweatband_h: 1.125 },
        'Trucker, mid crown': { crown_height: 3.5, visor_length: 2.875, visor_width: 7.25, circ_min: 21.625, circ_max: 23.625, sweatband_h: 1.125 }
      } },
    beanie: { name: 'Beanie', plural: 'Beanies', views: ['FLAT'], poms: BEANIE_POMS, seams: BEANIE_SEAMS, bom: BEANIE_BOM, sizes: ['OSFA'], base: 'OSFA',
      fits: {
        'Cuffed': { beanie_length: 12, beanie_width: 8.5, cuff_h: 3 },
        'Short, no cuff': { beanie_length: 8, beanie_width: 8.5, cuff_h: 0 }
      } },
    bandana: { name: 'Bandana', plural: 'Bandanas', views: ['FLAT'], poms: BANDANA_POMS, seams: BANDANA_SEAMS, bom: BANDANA_BOM, sizes: ['OS'], base: 'OS',
      fits: {
        'Standard 22 inch': { width: 22, height: 22, hem: 0.25 },
        'Large 27 inch': { width: 27, height: 27, hem: 0.25 }
      } },
    custom: { name: 'Something else', plural: 'Other', views: [], poms: [], seams: [seam('Main seams', '514', 10, 0.375, '')], bom: [bom('Main fabric', '', ''), bom('Sewing thread', '', ''), bom('Label', '', '')], sizes: ['S', 'M', 'L', 'XL'], base: 'L', fits: { 'Blank': {} } }
  };
  TP.GARMENT_ORDER = ['tee', 'longsleeve', 'hoodie', 'ziphoodie', 'crewneck', 'pants', 'shorts', 'cap', 'beanie', 'bandana', 'custom'];

  TP.pomDefs = function (garment) {
    var g = TP.GARMENTS[garment] || TP.GARMENTS.custom, o = {}, i;
    for (i = 0; i < g.poms.length; i++) o[g.poms[i].k] = g.poms[i];
    return o;
  };

  /* Size letters A, B, C ... AA, AB for the codes on the drawing. */
  TP.code = function (i) {
    var s = ''; i = i + 1;
    while (i > 0) { var r = (i - 1) % 26; s = String.fromCharCode(65 + r) + s; i = Math.floor((i - 1) / 26); }
    return s;
  };

  /* Build a new pack. vals = the base-size numbers; every other size is graded from them. */
  TP.newPack = function (garment, fitName, opts) {
    opts = opts || {};
    var g = TP.GARMENTS[garment] || TP.GARMENTS.custom;
    var fit = fitName && g.fits[fitName] ? g.fits[fitName] : null;
    var sizes = (opts.sizes || g.sizes).slice();
    var base = sizes.indexOf(opts.base || g.base) >= 0 ? (opts.base || g.base) : sizes[Math.floor(sizes.length / 2)];
    var bi = sizes.indexOf(base), i, j;
    var pack = {
      id: TP.uid(), v: 1, created: new Date().toISOString(), updated: new Date().toISOString(),
      name: opts.name || ('NEW ' + g.name.toUpperCase()), styleNo: '', brand: 'GARRISON', season: '', designer: '', rev: '1',
      status: 'Draft', date: TP.today(), garment: TP.GARMENTS[garment] ? garment : 'custom', fit: fit ? fitName : '',
      units: 'in', opts: {}, sizes: sizes, baseSize: base, poms: [], seams: TP.copy(g.seams), bom: TP.copy(g.bom),
      colors: [{ name: 'Black', code: '', note: '' }], art: [], notes: '', source: null, images: [],
      labels: [
        { item: 'Neck label', desc: '', place: 'Center back neck, inside' },
        { item: 'Care label', desc: 'Fiber content, care, country of origin', place: 'Left side seam, inside' },
        { item: 'Hang tag', desc: '', place: '' },
        { item: 'Fold and bag', desc: 'Folded flat, one per clear bag, size sticker outside', place: '' }
      ]
    };
    for (i = 0; i < g.poms.length; i++) {
      var d = g.poms[i];
      var row = { k: d.k, n: d.n, how: d.how, tol: d.tol, g: d.g, on: !d.opt, src: fit ? 'est' : 'you', custom: false, vals: {} };
      if (fit && typeof fit[d.k] === 'number') {
        if (fit[d.k] === 0 && d.k === 'cuff_h') { row.on = false; }
        for (j = 0; j < sizes.length; j++) row.vals[sizes[j]] = Math.round((fit[d.k] + d.g * (j - bi)) * 1000) / 1000;
      } else if (fit && d.opt) { row.on = false; }
      pack.poms.push(row);
    }
    if (garment === 'pants' && fit && fit.cuff_h === 0) pack.opts.openLeg = true;
    if (garment === 'cap') { pack.opts.structured = fitName !== 'Dad hat, low crown'; pack.opts.flatVisor = fitName === 'Snapback, high crown'; pack.opts.mesh = fitName === 'Trucker, mid crown'; }
    return pack;
  };

  /* Read the numbers for one size as a plain object, only rows that are switched on. */
  TP.valsFor = function (pack, size) {
    var o = {}, i, r;
    for (i = 0; i < pack.poms.length; i++) {
      r = pack.poms[i];
      if (r.on && typeof r.vals[size] === 'number') o[r.k] = r.vals[size];
    }
    return o;
  };

  /* Fill every size from the base size using each row's grade. */
  TP.gradeRow = function (pack, row) {
    var bi = pack.sizes.indexOf(pack.baseSize), b = row.vals[pack.baseSize], j;
    if (typeof b !== 'number') return false;
    for (j = 0; j < pack.sizes.length; j++) row.vals[pack.sizes[j]] = Math.round((b + (row.g || 0) * (j - bi)) * 1000) / 1000;
    return true;
  };
})();
