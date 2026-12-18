# -*- coding: utf-8 -*-
"""MasrMap — the trunk roads and the main railway lines of Egypt.

Every route is a chain of real towns (the ids of build/cities.py) plus the
waypoints where the corridor bends away from the towns, so the line on the
map follows the way the road or the track really runs.

`via`  — the towns the route passes through, in the order it meets them.
`pts`  — one extra waypoint per gap between two towns, in the same order.
         (build/make_roads.py puts the first extra point in the first gap.)
"""

ROUTES = [
    # ══ the highways ══════════════════════════════════════════════
    dict(id='cairo-alexandria-desert-road', kind='road',
         en='Cairo–Alexandria Desert Road', ar='طريق القاهرة–الإسكندرية الصحراوي',
         via=['cairo', 'sixth-of-october', 'alexandria'],
         pts=[(31.08, 30.49), (30.43, 31.07)],
         en_f='The fast link between the capital and the Mediterranean: it cuts straight across the desert west of Cairo.',
         ar_f='أسرع طريق يربط العاصمة بالبحر المتوسط، يقطع صحراء غرب القاهرة في خط مستقيم.'),

    dict(id='mediterranean-coastal-road', kind='road',
         en='Mediterranean Coastal Road', ar='الطريق الساحلي المتوسط',
         via=['alexandria', 'marsa-matruh'],
         pts=[(30.10, 31.06)],
         en_f='It follows the Mediterranean shore from Alexandria westwards, past the beaches and the old summer camps of the North Coast.',
         ar_f='يسير بمحاذاة ساحل البحر المتوسط من الإسكندرية غرباً، مروراً بالشواطئ والمصايف القديمة بالساحل الشمالي.'),

    dict(id='cairo-fayoum-road', kind='road',
         en='Cairo–Faiyum Road', ar='طريق القاهرة–الفيوم',
         via=['cairo', 'fayoum'],
         pts=[(31.13, 29.65)],
         en_f='It runs south from the capital along the edge of the desert to the Faiyum oasis, the oldest cultivated land in Egypt.',
         ar_f='يمتد جنوباً من العاصمة على حدّ الصحراء حتى واحة الفيوم، أقدم أرض زراعة في مصر.'),

    dict(id='cairo-aswan-valley-road', kind='road',
         en='Cairo–Aswan Valley Road', ar='طريق الوادي',
         via=['cairo', 'giza', 'beni-suef', 'minya', 'asyut', 'sohag', 'qena', 'luxor', 'aswan'],
         pts=[(31.22, 30.03), (31.05, 29.55), (30.90, 28.60), (31.00, 27.70),
              (31.45, 26.93), (32.25, 26.35), (32.70, 25.94), (32.75, 24.90)],
         en_f='The old valley road runs beside the Nile from Cairo all the way to Aswan, through the heart of Upper Egypt.',
         ar_f='يمر طريق الوادي القديم بمحاذاة النيل من القاهرة حتى أسوان، في قلب الصعيد.'),

    dict(id='cairo-suez-road', kind='road',
         en='Cairo–Suez Road', ar='طريق القاهرة–السويس',
         via=['cairo', 'tenth-of-ramadan', 'fayed', 'suez'],
         pts=[(31.50, 30.20), (32.10, 30.30), (32.45, 30.05)],
         en_f='It crosses the eastern desert from Cairo to the canal at Suez, passing the new town of the 10th of Ramadan.',
         ar_f='يعبر الصحراء الشرقية من القاهرة حتى القناة عند السويس، ماراً بمدينة العاشر من رمضان.'),

    dict(id='cairo-suez-desert-road', kind='road',
         en='Cairo–Suez Desert Road', ar='طريق القاهرة–السويس الصحراوي',
         via=['cairo', 'suez'],
         pts=[(32.20, 29.82)],
         en_f='The newer desert highway joins the two cities across the open sand, skirting the western shore of the Gulf of Suez.',
         ar_f='الطريق الصحراوي الجديد يجمع المدينتين عبر الصحراء المفتوحة، بمحاذاة الساحل الغربي لخليج السويس.'),

    dict(id='ismailia-suez-road', kind='road',
         en='Ismailia–Suez Road', ar='طريق الإسماعيلية–السويس',
         via=['ismailia', 'suez'],
         pts=[(32.44, 30.22)],
         en_f='It runs beside the salt lakes at the north end of the canal, the old road down to the teal water of Suez.',
         ar_f='يمر بمحاذاة بحيرات الملح عند الطرف الشمالي للقناة، وهو الطريق القديم إلى مياه السويس.'),

    dict(id='cairo-port-said-road', kind='road',
         en='Cairo–Port Said Road', ar='طريق القاهرة–بورسعيد',
         via=['cairo', 'tenth-of-ramadan', 'zagazig', 'el-qantara', 'port-said'],
         pts=[(31.50, 30.25), (31.65, 30.70), (32.05, 30.85), (32.15, 31.10)],
         en_f='It runs north-east from the capital across the Delta to Port Said on the Mediterranean.',
         ar_f='يمتد شمال شرقاً من العاصمة عبر الدلتا حتى بورسعيد على البحر المتوسط.'),

    dict(id='cairo-damietta-road', kind='road',
         en='Cairo–Damietta Road', ar='طريق القاهرة–دمياط',
         via=['cairo', 'mansoura', 'damietta'],
         pts=[(31.35, 30.55), (31.62, 31.25)],
         en_f='It crosses the middle of the Delta from Cairo to Damietta, passing Mansoura on the way.',
         ar_f='يعبر وسط الدلتا من القاهرة إلى دمياط، ماراً بالمنصورة في الطريق.'),

    dict(id='red-sea-coastal-road', kind='road',
         en='Red Sea Coastal Road', ar='الطريق الساحلي على البحر الأحمر',
         via=['quseir', 'safaga', 'hurghada', 'marsa-alam'],
         pts=[(33.90, 26.50), (33.60, 27.00), (34.30, 26.10)],
         en_f='It follows the shore of the Red Sea from Quseir up to Hurghada and down to Marsa Alam, past the lagoons and the reefs.',
         ar_f='يسير بمحاذاة ساحل البحر الأحمر من قويس إلى الغردقة ثم مارسة علم، مروراً بالبحيرات والشعاب.'),

    dict(id='alexandria-alamein-road', kind='road',
         en='Alexandria–Alamein Road', ar='طريق الإسكندرية–العلمين',
         via=['alexandria'],
         pts=[(29.62, 30.83)],
         en_f='The desert road west of Alexandria that runs past the ruins of Alamein, the wartime town swallowed by the sand.',
         ar_f='الطريق الصحراوي غرب الإسكندرية، ويمر بأنقاض العلمين المدينة التي ابتلعها الرمل.'),

    dict(id='north-sinai-coastal-road', kind='road',
         en='North Sinai Coastal Road', ar='الطريق الساحلي بشمال سيناء',
         via=['el-arish', 'rafah'],
         pts=[(33.95, 31.22)],
         en_f='It follows the dunes of the Mediterranean shore from El Arish north to the far north of Sinai.',
         ar_f='يسير بمحاذاة كثبان ساحل البحر المتوسط من العريش شمالاً حتى أقصى شمال سيناء.'),

    # ══ the railways ══════════════════════════════════════════════
    dict(id='cairo-alexandria-railway', kind='rail',
         en='Cairo–Alexandria Railway', ar='خط القاهرة–الإسكندرية',
         via=['cairo', 'kafr-el-dawwar', 'alexandria'],
         pts=[(30.85, 30.75), (30.30, 31.00)],
         en_f='The oldest railway in Egypt: it follows the old coastal route from the capital to the Mediterranean.',
         ar_f='أقدم خط حديدي في مصر، يمر بالطريق الساحلي القديم من العاصمة إلى البحر المتوسط.'),

    dict(id='cairo-aswan-railway', kind='rail',
         en='Cairo–Aswan Railway', ar='خط القاهرة–أسوان',
         via=['cairo', 'beni-suef', 'minya', 'asyut', 'sohag', 'qena', 'luxor', 'aswan'],
         pts=[(31.20, 29.60), (30.85, 28.60), (31.10, 27.70), (31.40, 26.93),
              (32.20, 26.37), (32.70, 25.94), (32.80, 24.90)],
         en_f='The main line of the Egyptian railways: it follows the Nile from Cairo to Aswan through Upper Egypt.',
         ar_f='الخط الرئيسي في شبكة السكك الحديدية المصرية، يمر بالنيل من القاهرة إلى أسوان عبر الصعيد.'),

    dict(id='luxor-aswan-railway', kind='rail',
         en='Luxor–Aswan Railway', ar='خط الأقصر–أسوان',
         via=['luxor', 'kom-ombo', 'aswan'],
         pts=[(32.75, 25.00), (32.72, 24.65)],
         en_f='The line that runs beside the river between the two temple cities of Luxor and Aswan.',
         ar_f='الخط الذي يمشي بمحاذاة النهر بين مدينتي المعابد الأقصر وأسوان.'),

    dict(id='cairo-suez-railway', kind='rail',
         en='Cairo–Suez Railway', ar='خط القاهرة–السويس',
         via=['cairo', 'zagazig', 'el-qantara', 'ismailia', 'suez'],
         pts=[(31.40, 30.40), (31.75, 30.70), (32.10, 30.45), (32.42, 30.20)],
         en_f='It runs east through the Delta and then beside the canal all the way to Suez.',
         ar_f='يمتد شرقاً عبر الدلتا ثم بمحاذاة القناة حتى السويس.'),

    dict(id='cairo-port-said-railway', kind='rail',
         en='Cairo–Port Said Railway', ar='خط القاهرة–بورسعيد',
         via=['cairo', 'zagazig', 'el-qantara', 'port-said'],
         pts=[(31.40, 30.40), (31.78, 30.72), (32.15, 31.05)],
         en_f='The north-eastern line that climbs from the capital to Port Said on the Mediterranean.',
         ar_f='الخط الشمالي الشرقي الذي يصعد من العاصمة إلى بورسعيد على البحر المتوسط.'),

    dict(id='damietta-railway', kind='rail',
         en='Damietta Railway', ar='خط دمياط',
         via=['cairo', 'mansoura', 'damietta'],
         pts=[(31.30, 30.60), (31.60, 31.25)],
         en_f='It runs across the middle of the Delta to Damietta, the old port on a branch of the Nile.',
         ar_f='يمر وسط الدلتا حتى دمياط، الميناء القديم على فرع من النيل.'),

    dict(id='ismailia-suez-railway', kind='rail',
         en='Ismailia–Suez Railway', ar='خط الإسماعيلية–السويس',
         via=['ismailia', 'suez'],
         pts=[(32.42, 30.22)],
         en_f='The short line beside the salt lakes at the north end of the canal, built to serve the workers of the canal.',
         ar_f='الخط القصير بمحاذاة بحيرات الملح عند الطرف الشمالي للقناة، الذي بُني لخدمة عمال القناة.'),

    dict(id='tanta-kafr-el-sheikh-railway', kind='rail',
         en='Tanta–Kafr El Sheikh Railway', ar='خط طنطا–كفر الشيخ',
         via=['tanta', 'kafr-el-sheikh'],
         pts=[(30.95, 30.95)],
         en_f='A Delta line that runs west from Tanta into the rice country around Kafr El Sheikh.',
         ar_f='خط دلتا يمتد غرباً من طنطا إلى بلد الأرز حول كفر الشيخ.'),

    dict(id='beni-suef-fayoum-railway', kind='rail',
         en='Beni Suef–Faiyum Railway', ar='خط بني سويف–الفيوم',
         via=['beni-suef', 'fayoum'],
         pts=[(31.12, 29.70)],
         en_f='The branch line that links the Faiyum oasis with the main valley line at Beni Suef.',
         ar_f='الخط الفرعي الذي يربط واحة الفيوم بالخط الرئيسي في الوادي عند بني سويف.'),

    dict(id='aswan-abu-simbel-railway', kind='rail',
         en='Aswan–Abu Simbel Railway', ar='خط أسوان–أبو سمبل',
         via=['aswan', 'abu-simbel'],
         pts=[(32.72, 23.60), (32.90, 22.95)],
         en_f='It follows the west bank of Lake Nasser south to the temples of Abu Simbel.',
         ar_f='يمر بالضفة الغربية لبحيرة ناصر جنوباً حتى معابد أبو سمبل.'),
]
