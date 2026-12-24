import type { GradeBand, LessonRowPedagogicalRole, LessonRowPhase } from './columnSeparationSanitizer';
import { suggestVnies6CGamesForLesson } from '../data/vnies6CGamesBank';

export type MovementArchetypeId =
  | 'dau_co'
  | 'tay'
  | 'chan'
  | 'phoi_hop_than'
  | 'vuot_chuong_ngai'
  | 'lon_xuoi'
  | 'lan_xoay_than'
  | 'bat_nhay_day'
  | 'di_chay_doi_huong'
  | 'td_vuon_tho_dieu_hoa'
  | 'td_cac_dong_tac'
  | 'td_dung_cu'
  | 'dhdn_hang_ngu'
  | 'dhdn_quay_di_deu'
  | 'bong_ro'
  | 'boi_loi'
  | 'general_motor';

export type GameArchetypeId =
  | 'hieu_lenh_phan_xa'
  | 'dong_dao_nhip_dieu'
  | 'tiep_suc_toc_do'
  | 'bat_nhay_thang_bang'
  | 'bong_nem_dich'
  | 'general_game';

export type FitnessArchetypeId =
  | 'suc_manh_chan_bat'
  | 'suc_manh_tay_than'
  | 'suc_nhanh_linh_hoat'
  | 'suc_ben_dieu_hoa';

export interface MovementCompetencyProfile {
  id: MovementArchetypeId;
  /** Exact biomechanical self-adjustment focus students discover */
  bodyControlCue: string;
  /** Default typical technical error students learn to detect & fix */
  typicalErrorCue: string;
  /** What students actually learn through THIS movement */
  whatStudentsLearn: string;
  /** Specific skills cultivated */
  skillsCue: string;
  /** Specific virtues cultivated */
  qualitiesCue: string;
  /** Authentic real-life transfer of THIS movement */
  realLifeTransfer: string;
  /** 3-level student differentiation tailored to THIS movement */
  differentiation: {
    cht: string; // Cần hỗ trợ
    ht: string;  // Đạt / Hoàn thành
    htt: string; // Nổi trội / Hoàn thành tốt
  };
}

export interface GameCompetencyProfile {
  id: GameArchetypeId;
  /** Core motor & cognitive skill built by THIS game */
  gameSkillCue: string;
  /** Specific virtues & social interactions revealed during play */
  gameQualityCue: string;
  /** Teacher differentiation adjustment during game */
  teacherDiffCue: string;
  /** Student differentiation expression during game */
  studentDiffCue: string;
}

export interface FitnessCompetencyProfile {
  id: FitnessArchetypeId;
  motorFocus: string;
  safetyBreathCue: string;
  studentSelfMonitor: string;
  qualitiesCue: string;
}

const MOVEMENT_PROFILES: Record<MovementArchetypeId, MovementCompetencyProfile> = {
  dau_co: {
    id: 'dau_co',
    bodyControlCue: 'giữ trục đầu – cổ – vai – lưng thẳng và kiểm soát biên độ khớp cổ êm dịu',
    typicalErrorCue: 'gập cả lưng, nhún vai hoặc xoay lệch cả thân theo đầu',
    whatStudentsLearn:
      'biết quan sát phân biệt hướng chuyển động của đầu – cổ và tự cảm nhận, điều chỉnh trục đầu – vai – lưng thẳng khi tập luyện',
    skillsCue: 'quan sát trực quan, tự điều chỉnh tư thế cổ – vai và giữ cân bằng ánh mắt',
    qualitiesCue: 'tính cẩn thận, tự giác, kỷ luật và ý thức giữ an toàn khớp cổ',
    realLifeTransfer: 'tự vận động thư giãn cổ – vai đúng cách sau giờ ngồi học và giữ tư thế ngồi học thẳng lưng',
    differentiation: {
      cht: 'tập chậm từng hướng, chủ động hỏi để giữ vai – thân thẳng không gập lưng',
      ht: 'tự thực hiện đúng hướng, biên độ cơ bản và nhận ra khi vai bị lệch để chỉnh ngay',
      htt: 'thực hiện mềm mại, chuẩn trục đầu – cổ và chủ động quan sát, hỗ trợ bạn chỉnh tư thế'
    }
  },
  tay: {
    id: 'tay',
    bodyControlCue: 'kiểm soát góc độ, biên độ khớp vai – khuỷu tay và giữ thân người thẳng cân đối',
    typicalErrorCue: 'co khuỷu tay, rụt vai, vung tay lệch hướng hoặc nghiêng thân',
    whatStudentsLearn:
      'biết quan sát định hướng không gian của cánh tay và tự điều chỉnh độ thẳng, độ cao tay mà vẫn giữ thân người vững',
    skillsCue: 'định hướng không gian tay, kiểm soát biên độ khớp vai và phối hợp tay – thân',
    qualitiesCue: 'sự dứt khoát, tự giác, kiên trì và tác phong gọn gàng',
    realLifeTransfer: 'vận dụng vào bài khởi động, vươn vai thư giãn tay giữa giờ và sinh hoạt hằng ngày',
    differentiation: {
      cht: 'tập chậm theo từng vị trí tay cơ bản, nhờ bạn/hướng dẫn chỉnh độ cao vai – khuỷu tay',
      ht: 'tự đưa tay đúng phương hướng, biên độ và tự sửa khi thấy tay bị trùng khuỷu',
      htt: 'thực hiện dứt khoát, chuẩn biên độ hai tay đều nhau và hỗ trợ bạn điều chỉnh góc tay'
    }
  },
  chan: {
    id: 'chan',
    bodyControlCue: 'chuyển trọng tâm vững vàng, giữ thăng bằng và đúng hướng mũi bàn chân – đầu gối',
    typicalErrorCue: 'mất thăng bằng, kiễng gót chao đảo, chụm gối vào trong hoặc dậm chân nặng',
    whatStudentsLearn:
      'biết kiểm soát trọng tâm cơ thể trên một hoặc hai chân và tự điều chỉnh tư thế đầu gối, bàn chân giữ thăng bằng ổn định',
    skillsCue: 'kiểm soát trọng tâm, giữ thăng bằng động – tĩnh và phối hợp nhịp chân',
    qualitiesCue: 'sự kiên trì, bình tĩnh, tự tin và ý thức giữ an toàn khớp gối – cổ chân',
    realLifeTransfer: 'vận dụng giữ thăng bằng vững vàng khi đi lại, lên xuống cầu thang và vui chơi an toàn',
    differentiation: {
      cht: 'tập chậm với biên độ vừa phải, chủ động nhờ hỗ trợ khi mất thăng bằng để giữ trụ vững',
      ht: 'tự chuyển trọng tâm chắc chắn, đúng hướng chân và tự chỉnh được lỗi chao đảo',
      htt: 'thực hiện vững vàng, nhịp nhàng, giữ thăng bằng ổn định và hướng dẫn bạn đặt mũi chân đúng'
    }
  },
  phoi_hop_than: {
    id: 'phoi_hop_than',
    bodyControlCue: 'phối hợp đồng bộ tay – chân – thân mình và điều chỉnh trọng tâm liên tục không lệch trục',
    typicalErrorCue: 'lệch nhịp giữa tay và chân, xoay thân vội mất thăng bằng hoặc quên thứ tự động tác',
    whatStudentsLearn:
      'biết kết nối tuần tự nhiều bộ phận cơ thể và tự điều chỉnh nhịp phối hợp tay – chân – thân cho hài hòa',
    skillsCue: 'tư duy trình tự vận động, phối hợp toàn thân và tự phát hiện lệch nhịp',
    qualitiesCue: 'sự tập trung cao, khéo léo, kiên trì và tinh thần hợp tác',
    realLifeTransfer: 'vận dụng vào các hoạt động sinh hoạt cần phối hợp linh hoạt tay – chân hằng ngày',
    differentiation: {
      cht: 'tách tập chậm từng phần tay – chân trước khi ghép, chủ động hỏi khi quên thứ tự',
      ht: 'tự ghép đúng trình tự tay – chân cơ bản và điều chỉnh kịp khi bị lệch nhịp',
      htt: 'phối hợp toàn thân mượt mà, đúng nhịp liên hoàn và chủ động hỗ trợ bạn ghép động tác'
    }
  },
  vuot_chuong_ngai: {
    id: 'vuot_chuong_ngai',
    bodyControlCue: 'ước lượng khoảng cách vật cản, phối hợp mắt quan sát – bước chân và giữ thăng bằng khi vượt qua',
    typicalErrorCue: 'chạm vật cản, bước quá gấp mất thăng bằng hoặc cúi gằm mặt không quan sát phía trước',
    whatStudentsLearn:
      'biết quan sát ước lượng khoảng cách, chủ động điều chỉnh độ dài bước chân và giữ thăng bằng an toàn khi vượt chướng ngại vật',
    skillsCue: 'ước lượng không gian, phối hợp mắt – chân linh hoạt và xử lí an toàn khi di chuyển',
    qualitiesCue: 'sự bình tĩnh, dũng cảm, khéo léo và ý thức phòng tránh va chạm an toàn',
    realLifeTransfer: 'biết quan sát đường đi, chủ động tránh vật cản và giữ an toàn khi di chuyển ngoài thực tế',
    differentiation: {
      cht: 'di chuyển tốc độ chậm, cự ly vật cản rộng hơn và chủ động điều chỉnh bước theo gợi ý',
      ht: 'vượt chướng ngại vật đúng đường, không chạm vật cản và tự điều chỉnh được nhịp bước',
      htt: 'di chuyển linh hoạt, giữ tốc độ đều đẹp không chững nhịp và hướng dẫn bạn căn bước chân'
    }
  },
  lon_xuoi: {
    id: 'lon_xuoi',
    bodyControlCue:
      'cúi đầu thu cằm sát ngực, đặt hai tay rộng bằng vai trên nệm, đạp chân nâng hông và cuộn tròn lưng tiếp xúc nệm bằng gáy – vai (không chống đỉnh đầu)',
    typicalErrorCue:
      'ngẩng đầu chống đỉnh đầu xuống nệm, mở rộng gối không cuộn tròn lưng hoặc đặt tay lệch làm lăn xiên',
    whatStudentsLearn:
      'biết cảm nhận tư thế thu cằm bảo vệ cổ, cuộn tròn lưng trên nệm và tự kiểm soát thăng bằng đứng dậy an toàn sau khi lộn xuôi',
    skillsCue: 'thu cằm bảo vệ đốt sống cổ, cuộn tròn lưng trên nệm và định hướng thăng bằng sau khi lộn',
    qualitiesCue: 'sự bình tĩnh, dũng cảm, cẩn trọng và ý thức tự giác bảo đảm an toàn trên nệm tập',
    realLifeTransfer:
      'rèn phản xạ thu cằm, cuộn tròn lưng giảm chấn an toàn khi vô tình vấp ngã trong sinh hoạt hằng ngày',
    differentiation: {
      cht: 'tập bài bổ trợ ngồi xổm thu cằm lăn tròn lưng trên nệm có hỗ trợ bảo hiểm cổ – vai từng lượt',
      ht: 'thực hiện đúng trình tự đặt tay rộng bằng vai, thu cằm sát ngực, cuộn lưng lộn xuôi trên nệm và đứng dậy thăng bằng',
      htt: 'lộn xuôi tròn gọn, thẳng trục trên nệm, đứng dậy nhanh nhẹn và chủ động quan sát nhắc bạn thu cằm an toàn'
    }
  },
  lan_xoay_than: {
    id: 'lan_xoay_than',
    bodyControlCue: 'định hướng không gian cơ thể ở tư thế nằm, kiểm soát lực đẩy tay – hông và giữ trục thân thẳng',
    typicalErrorCue: 'tách chân, đẩy tay lệch lực làm thân xoay xiên hoặc ngẩng đầu sai trục',
    whatStudentsLearn:
      'biết cảm nhận trục cơ thể khi nằm và chủ động điều tiết lực tay – hông để lăn gọn gàng, đúng hướng an toàn',
    skillsCue: 'định hướng cơ thể trong không gian, kiểm soát lực đẩy và giữ trục thân thẳng',
    qualitiesCue: 'sự mạnh dạn, tự tin, cẩn trọng và ý thức bảo vệ an toàn bản thân',
    realLifeTransfer: 'rèn phản xạ giữ trục cơ thể và biết cách thu người lăn giảm chấn an toàn khi trượt ngã',
    differentiation: {
      cht: 'thực hiện chậm từng nửa vòng trên thảm, chủ động nhờ điều chỉnh vị trí tay đẩy – khép chân',
      ht: 'tự kiểm soát hướng lăn thẳng, khép chân – áp tay gọn và nhận ra khi bị lệch hướng',
      htt: 'lăn tròn gọn, dứt khoát, làm chủ tốc độ – hướng xoay và quan sát hỗ trợ bạn giữ trục thẳng'
    }
  },
  bat_nhay_day: {
    id: 'bat_nhay_day',
    bodyControlCue: 'ước lượng lực bật, phối hợp đánh tay – bật chân và tiếp đất bằng nửa trước bàn chân chùng gối giảm chấn',
    typicalErrorCue: 'tiếp đất bằng cả bàn chân thẳng gối gây chấn động, hoặc lệch nhịp quay dây – bật nhảy',
    whatStudentsLearn:
      'biết điều tiết lực bật vừa sức, tiếp đất êm an toàn và cảm nhận nhịp điệu bật nhảy đều đặn',
    skillsCue: 'kiểm soát lực bật – tiếp đất an toàn, phối hợp nhịp tay chân và cảm nhận nhịp điệu',
    qualitiesCue: 'sự nhanh nhẹn, kiên trì, tự tin vượt thử thách và tự chăm sóc sức khỏe',
    realLifeTransfer: 'biết cách bật nhảy – tiếp đất an toàn khi vui chơi và tự tập nhảy dây rèn thể lực hằng ngày',
    differentiation: {
      cht: 'tập bật chậm tại chỗ chú trọng tiếp đất êm chùng gối, chủ động hỏi khi lệch nhịp bật',
      ht: 'bật đúng hướng, tiếp đất mềm gối đúng kỹ thuật và tự điều chỉnh được nhịp bật đều',
      htt: 'bật cao/xa linh hoạt, giữ nhịp liên tục bền bỉ và chủ động hỗ trợ bạn sửa tiếp đất êm'
    }
  },
  di_chay_doi_huong: {
    id: 'di_chay_doi_huong',
    bodyControlCue: 'giữ thân hơi đổ trước, đánh tay dọc thân, đặt bàn chân đúng hướng và kiểm soát tốc độ khi chuyển hướng',
    typicalErrorCue: 'đánh tay ngang thân, chạy cứng người hoặc phanh gấp mất thăng bằng khi đổi hướng',
    whatStudentsLearn:
      'biết điều chỉnh tư thế thân – tay – chân và tự kiểm soát tốc độ, thăng bằng khi đi nhanh hoặc chạy đổi hướng',
    skillsCue: 'kiểm soát tốc độ, chuyển hướng linh hoạt và giữ khoảng cách an toàn khi di chuyển',
    qualitiesCue: 'sự nhanh nhẹn, kỷ luật đường chạy, bền bỉ và tinh thần nỗ lực',
    realLifeTransfer: 'vận dụng chạy bộ đúng tư thế rèn sức bền và di chuyển an toàn trong không gian đông người',
    differentiation: {
      cht: 'chạy/đi tốc độ vừa phải đúng đường quy định, chú trọng đánh tay dọc thân theo nhắc nhở',
      ht: 'thực hiện đúng tư thế di chuyển, chuyển hướng gọn và tự nhận ra lỗi đánh tay ngang để sửa',
      htt: 'di chuyển nhanh, đổi hướng linh hoạt không giảm tốc nhiều và hỗ trợ bạn chỉnh nhịp đánh tay'
    }
  },
  td_vuon_tho_dieu_hoa: {
    id: 'td_vuon_tho_dieu_hoa',
    bodyControlCue: 'phối hợp nhịp hít vào sâu bằng mũi – thở ra chậm bằng miệng đồng bộ với biên độ vươn mở lồng ngực',
    typicalErrorCue: 'tập quá nhanh không đồng bộ hơi thở, nín thở hoặc thả lỏng chưa thật sự thoải mái',
    whatStudentsLearn:
      'biết lắng nghe và tự điều tiết nhịp thở kết hợp chuyển động nhẹ nhàng để điều hòa cơ thể sau vận động',
    skillsCue: 'kiểm soát nhịp thở sâu, cảm nhận nhịp chậm và tự hồi phục thể trạng',
    qualitiesCue: 'sự bình tĩnh, nhẹ nhàng, tự giác và ý thức chăm sóc sức khỏe bản thân',
    realLifeTransfer: 'vận dụng hít thở sâu thả lỏng khi mệt, căng thẳng hoặc sau mỗi buổi tập thể dục buổi sáng',
    differentiation: {
      cht: 'tập trung cảm nhận nhịp hít vào – thở ra rõ ràng theo nhịp đếm chậm, chủ động hỏi khi hụt hơi',
      ht: 'thực hiện đều nhịp 8 nhịp, phối hợp đúng nhịp thở với biên độ vươn tay – thả lỏng',
      htt: 'thực hiện khoan thai, mềm mại, kiểm soát hơi thở sâu đều và làm mẫu giúp bạn bắt đúng nhịp'
    }
  },
  td_cac_dong_tac: {
    id: 'td_cac_dong_tac',
    bodyControlCue: 'cảm nhận chính xác nhịp đếm 8 nhịp, đúng biên độ từng khớp tay – chân – thân và chuyển nhịp dứt khoát',
    typicalErrorCue: 'sai nhịp 2×8, biên độ tay chân chưa đủ căng hoặc quên điểm dừng cuối mỗi nhịp',
    whatStudentsLearn:
      'biết quan sát phân tích trình tự 8 nhịp và tự điều chỉnh biên độ tay – chân – thân người đồng đều theo nhịp đếm',
    skillsCue: 'cảm nhận nhịp điệu 2×8, ghi nhớ trình tự động tác và tự phát hiện lỗi sai biên độ',
    qualitiesCue: 'sự chăm chỉ, kỷ luật đồng đều, tự giác rèn luyện và tinh thần tập thể',
    realLifeTransfer: 'tự tập bài thể dục buổi sáng và thể dục giữa giờ đều đặn để giữ gìn vóc dáng, sức khỏe',
    differentiation: {
      cht: 'tập chậm theo từng 4 nhịp một, chủ động hỏi và quan sát bạn bên cạnh để nhớ đúng thứ tự',
      ht: 'tự thực hiện đúng 2×8 nhịp cơ bản, nhận ra lỗi sai biên độ tay/chân và tự chỉnh kịp thời',
      htt: 'tập dứt khoát, đẹp mắt, giữ nhịp chuẩn khi ghép liên hoàn và hỗ trợ bạn điều chỉnh biên độ'
    }
  },
  td_dung_cu: {
    id: 'td_dung_cu',
    bodyControlCue: 'cầm nắm dụng cụ (vòng/gậy/cờ) chắc tay, kiểm soát biên độ khớp cùng quỹ đạo dụng cụ và giữ khoảng cách an toàn',
    typicalErrorCue: 'vung dụng cụ lệch phương hướng, cầm lỏng dễ rơi hoặc đứng quá sát bạn gây mất an toàn',
    whatStudentsLearn:
      'biết kết hợp điều khiển dụng cụ ăn khớp với chuyển động cơ thể và chủ động giữ khoảng cách an toàn xung quanh',
    skillsCue: 'điều khiển dụng cụ khéo léo, phối hợp tay – mắt – nhịp 8 nhịp và giữ an toàn khoảng cách',
    qualitiesCue: 'sự khéo léo, cẩn thận, trách nhiệm bảo quản dụng cụ và tinh thần hợp tác',
    realLifeTransfer: 'biết kiểm soát đồ vật an toàn khi vận động và hình thành thói quen giữ gìn dụng cụ tập luyện',
    differentiation: {
      cht: 'tập chậm nắm chắc cách cầm và hướng đưa dụng cụ, chủ động nhờ chỉnh khi dụng cụ bị lệch',
      ht: 'phối hợp đúng nhịp 8 nhịp cùng dụng cụ, giữ khoảng cách an toàn và tự chỉnh được góc cầm',
      htt: 'điều khiển dụng cụ gọn đẹp, nhịp nhàng, dứt khoát và chủ động hỗ trợ bạn chỉnh hướng cầm'
    }
  },
  dhdn_hang_ngu: {
    id: 'dhdn_hang_ngu',
    bodyControlCue: 'định hướng không gian hàng dọc/hàng ngang/vòng tròn, ước lượng cự ly 1 sải tay – khuỷu tay và phản xạ nhanh theo khẩu lệnh',
    typicalErrorCue: 'xếp lệch hàng, chen lấn sai cự ly hoặc phản ứng chậm chưa dứt khoát khi nghe khẩu lệnh',
    whatStudentsLearn:
      'biết định hướng vị trí của mình trong tập thể, tự căn chỉnh hàng thẳng – cự ly chuẩn và phản xạ nhanh theo khẩu lệnh',
    skillsCue: 'định hướng không gian tập thể, lắng nghe khẩu lệnh và tự tổ chức hàng ngũ kỷ luật',
    qualitiesCue: 'tác phong nhanh nhẹn, tính kỷ luật, trật tự và tinh thần tập thể',
    realLifeTransfer: 'tự giác xếp hàng ngay ngắn, trật tự khi chào cờ, ra vào lớp và ở nơi công cộng',
    differentiation: {
      cht: 'quan sát vị trí bạn đứng trước/bên cạnh để tự căn thẳng hàng, chủ động hỏi khi nhầm vị trí',
      ht: 'phản xạ nhanh theo khẩu lệnh, giữ thẳng hàng – đúng cự ly và tự chỉnh khi hàng bị xô lệch',
      htt: 'tác phong nhanh nhẹn, dứt khoát, chủ động hô/điều hành dóng hàng và nhắc bạn chỉnh cự ly'
    }
  },
  dhdn_quay_di_deu: {
    id: 'dhdn_quay_di_deu',
    bodyControlCue: 'dùng đúng gót chân – mũi chân làm trụ khi quay, giữ thân thẳng và phối hợp đánh tay – bước chân đúng nhịp 1–2',
    typicalErrorCue: 'nhầm hướng trái/phải, xoay bằng cả bàn chân chao đảo hoặc đi đều cùng tay cùng chân',
    whatStudentsLearn:
      'biết phân biệt nhanh phương hướng trái – phải – sau, giữ trục trụ khi quay và tự kiểm soát nhịp bước chân – đánh tay đồng đều',
    skillsCue: 'định hướng trái/phải chính xác, giữ trục thăng bằng khi quay và đồng bộ nhịp 1–2',
    qualitiesCue: 'sự tập trung, tính kỷ luật nghiêm túc, tự chủ và tác phong chuẩn mực',
    realLifeTransfer: 'rèn tư thế đi đứng ngay ngắn, tự tin và định hướng trái – phải chính xác trong sinh hoạt',
    differentiation: {
      cht: 'tập chậm xác định rõ chân trụ và hướng quay/nhịp chân trái nhịp 1, chủ động nhờ bạn nhắc nhịp',
      ht: 'quay đúng hướng không chao đảo, bước chân – đánh tay đúng nhịp và tự nhận ra khi lệch nhịp 1–2',
      htt: 'thực hiện dứt khoát, thẳng hàng, giữ nhịp đều cho cả tổ và hỗ trợ bạn sửa lỗi cùng tay cùng chân'
    }
  },
  bong_ro: {
    id: 'bong_ro',
    bodyControlCue: 'cảm nhận bóng bằng các đầu ngón tay, điều tiết lực đẩy – độ nảy bóng và kết hợp mắt quan sát không gian',
    typicalErrorCue: 'đập bóng bằng cả lòng bàn tay gây mất kiểm soát, cúi gằm nhìn bóng hoặc truyền bóng thiếu lực',
    whatStudentsLearn:
      'biết điều khiển bóng bằng cảm giác đầu ngón tay, ước lượng lực chuyền/dẫn bóng và ngẩng đầu quan sát phối hợp đồng đội',
    skillsCue: 'cảm giác bóng tay – mắt, ước lượng lực – hướng và giao tiếp phối hợp đồng đội',
    qualitiesCue: 'sự khéo léo, bình tĩnh, tinh thần đồng đội, chia sẻ và trung thực',
    realLifeTransfer: 'vận dụng vui chơi thể thao lành mạnh giờ ra chơi, phát triển phản xạ và gắn kết bạn bè',
    differentiation: {
      cht: 'tập chậm cảm nhận độ nảy tại chỗ hoặc cự ly chuyền ngắn, chủ động hỏi cách mở ngón tay đón bóng',
      ht: 'dẫn/chuyền bóng đúng kỹ thuật cơ bản bằng đầu ngón tay và tự chỉnh khi bóng nảy lệch hướng',
      htt: 'kiểm soát bóng linh hoạt kết hợp quan sát không gian, di chuyển mượt và hỗ trợ bạn sửa lực tay'
    }
  },
  boi_loi: {
    id: 'boi_loi',
    bodyControlCue: 'giữ bình tĩnh dưới nước, kiểm soát nhịp hít bằng miệng – thở ra đều bằng mũi/miệng và giữ thân nổi ngang',
    typicalErrorCue: 'gồng cứng cơ thể, nín thở quá lâu, đạp chân gập gối quá nhiều hoặc hốt hoảng khi nước vào mặt',
    whatStudentsLearn:
      'biết làm chủ tâm lí bình tĩnh, tự điều tiết nhịp thở và cảm nhận lực nâng của nước để giữ thân nổi an toàn',
    skillsCue: 'kiểm soát hơi thở dưới nước, thả lỏng giữ nổi thân và tuân thủ quy tắc an toàn hồ bơi',
    qualitiesCue: 'sự bình tĩnh, dũng cảm, kỷ luật an toàn tuyệt đối và ý thức phòng chống đuối nước',
    realLifeTransfer: 'hình thành kỹ năng tự bảo vệ an toàn khi tiếp xúc môi trường nước và phòng tránh đuối nước',
    differentiation: {
      cht: 'tập chậm tại chỗ bám thành bể/dụng cụ nổi, chủ động báo hiệu ngay khi mệt hoặc khó thở',
      ht: 'thực hiện đúng nhịp thở, giữ thân nổi và đập chân đều nhịp theo yêu cầu an toàn',
      htt: 'thả lỏng lướt nước gọn, phối hợp nhịp thở – đạp chân nhịp nhàng và khích lệ bạn mạnh dạn'
    }
  },
  general_motor: {
    id: 'general_motor',
    bodyControlCue: 'giữ đúng tư thế chuẩn bị, kiểm soát phương hướng, biên độ động tác và nhịp điệu vận động hài hòa',
    typicalErrorCue: 'sai tư thế chuẩn bị, biên độ chưa rõ hoặc thực hiện vội vàng lệch nhịp',
    whatStudentsLearn:
      'biết quan sát nhận biết tư thế chuẩn, tự cảm nhận và điều chỉnh cơ thể khi thực hiện động tác cơ bản',
    skillsCue: 'quan sát kỹ thuật, tự thực hiện – tự sửa lỗi và tập trung giữ kỷ luật luyện tập',
    qualitiesCue: 'sự tự giác, kỷ luật, kiên trì và tinh thần hợp tác hỗ trợ bạn',
    realLifeTransfer: 'vận dụng rèn luyện thể dục hằng ngày, nâng cao sức khỏe và tác phong nhanh nhẹn',
    differentiation: {
      cht: 'tập chậm từng phần kỹ thuật nền, chủ động hỏi và điều chỉnh theo hướng dẫn của bạn/người hướng dẫn',
      ht: 'tự thực hiện đúng động tác cơ bản, tập trung kỷ luật và tự nhận ra, sửa được lỗi chính',
      htt: 'thực hiện chuẩn xác, nhịp nhàng, làm chủ biên độ – nhịp điệu và chủ động hỗ trợ bạn cùng tổ'
    }
  }
};

const GAME_PROFILES: Record<GameArchetypeId, GameCompetencyProfile> = {
  hieu_lenh_phan_xa: {
    id: 'hieu_lenh_phan_xa',
    gameSkillCue: 'lắng nghe tập trung, phản xạ chuyển động nhanh đúng tín hiệu và kiểm soát cơ thể dừng/đổi hướng kịp thời',
    gameQualityCue: 'sự tập trung, trung thực tự nhận lỗi khi làm sai hiệu lệnh và vui chơi hòa đồng',
    teacherDiffCue: 'điều chỉnh tốc độ khẩu lệnh từ chậm đến nhanh để cả nhóm còn chậm lẫn nhóm nhanh nhạy đều được trải nghiệm',
    studentDiffCue: 'nhóm còn chậm tập trung lắng nghe kỹ hiệu lệnh; nhóm nhanh nhạy xử lí chính xác và động viên bạn'
  },
  dong_dao_nhip_dieu: {
    id: 'dong_dao_nhip_dieu',
    gameSkillCue: 'phối hợp nhịp vận động ăn khớp cùng lời đồng dao/vòng tròn, giữ khoảng cách và phản ứng linh hoạt khi kết thúc nhịp',
    gameQualityCue: 'sự thân thiện, gắn kết tập thể, nhường nhịn và cổ vũ vui tươi văn minh',
    teacherDiffCue: 'khích lệ nhóm rụt rè mạnh dạn hòa nhập vòng chơi và hướng dẫn nhóm năng động giữ nhịp đều cho bạn',
    studentDiffCue: 'biết giữ nhịp chung, chia sẻ vị trí an toàn và hòa nhập vui vẻ không phân biệt nhanh – chậm'
  },
  tiep_suc_toc_do: {
    id: 'tiep_suc_toc_do',
    gameSkillCue: 'ước lượng khoảng cách chạy – trao tín hiệu tiếp sức đúng vạch và phối hợp chiến thuật đồng đội',
    gameQualityCue: 'tinh thần đoàn kết, tuân thủ luật xuất phát trung thực, nỗ lực hết mình và cổ vũ văn minh',
    teacherDiffCue: 'cân bằng đội hình và cự ly chạy phù hợp thể lực từng đối tượng để mọi thành viên đều có cơ hội đóng góp',
    studentDiffCue: 'nhóm thể lực yếu nỗ lực hoàn thành đúng luật an toàn; nhóm nhanh hỗ trợ chiến thuật và cổ vũ đồng đội'
  },
  bat_nhay_thang_bang: {
    id: 'bat_nhay_thang_bang',
    gameSkillCue: 'kiểm soát lực bật nhảy – tiếp đất giữ thăng bằng đúng ô/vạch và chuyển đổi trụ chân linh hoạt',
    gameQualityCue: 'sự kiên trì không bỏ cuộc, trung thực không giẫm vạch và biết động viên bạn vượt thử thách',
    teacherDiffCue: 'linh hoạt độ rộng ô/vạch bật phù hợp sức bật từng em, nhắc tiếp đất êm bảo đảm an toàn khớp',
    studentDiffCue: 'tự điều chỉnh lực bật vừa sức giữ thăng bằng tốt, tuân thủ vạch quy định và cổ vũ bạn hoàn thành lượt'
  },
  bong_nem_dich: {
    id: 'bong_nem_dich',
    gameSkillCue: 'ước lượng hướng và lực ném/chuyền bóng bằng sự phối hợp tay – mắt cùng di chuyển bắt bóng gọn gàng',
    gameQualityCue: 'tinh thần hợp tác công bằng, bình tĩnh tự tin khi thi đấu và chia sẻ lượt chơi với bạn',
    teacherDiffCue: 'linh hoạt cự ly đích/chuyền bóng phù hợp sức tay để ai cũng có trải nghiệm ném/bắt thành công',
    studentDiffCue: 'biết tự căn chỉnh lực tay sau mỗi lượt chưa trúng đích và phối hợp ăn ý, động viên bạn cùng đội'
  },
  general_game: {
    id: 'general_game',
    gameSkillCue: 'vận dụng linh hoạt kỹ năng vận động đã học vào tình huống chơi thực tế, phản xạ nhanh và giữ an toàn',
    gameQualityCue: 'tinh thần đoàn kết, trung thực chấp hành luật chơi, kiểm soát cảm xúc thắng/thua và cổ vũ văn minh',
    teacherDiffCue: 'quan sát bố trí đội hình cân bằng, khích lệ nhóm rụt rè tham gia tích cực và ghi nhận lối chơi đẹp',
    studentDiffCue: 'chủ động nắm luật, hợp tác nhịp nhàng cùng đồng đội và hỗ trợ, khích lệ bạn cùng hoàn thành lượt chơi'
  }
};

const FITNESS_PROFILES: Record<FitnessArchetypeId, FitnessCompetencyProfile> = {
  suc_manh_chan_bat: {
    id: 'suc_manh_chan_bat',
    motorFocus: 'sức mạnh cơ chân, sức bật và tư thế chùng gối tiếp đất giảm chấn',
    safetyBreathCue: 'tiếp đất bằng nửa trước bàn chân, giữ lưng thẳng và hít thở sâu trong quãng nghỉ',
    studentSelfMonitor: 'biết lắng nghe độ mỏi cơ chân, giữ gối thẳng trục và tự điều tiết nhịp bật vừa sức',
    qualitiesCue: 'sự kiên trì, chăm chỉ và ý thức tập luyện an toàn'
  },
  suc_manh_tay_than: {
    id: 'suc_manh_tay_than',
    motorFocus: 'sức mạnh tay – vai – cơ thân mình và khả năng giữ trục thân ổn định',
    safetyBreathCue: 'không nín thở khi dùng lực, giữ lưng – hông thẳng không võng lưng',
    studentSelfMonitor: 'biết cảm nhận lực tay – thân mình, điều chỉnh nhịp thở đều và dừng nghỉ đúng lúc khi mỏi',
    qualitiesCue: 'ý chí vượt khó, tự giác và kiên trì rèn luyện'
  },
  suc_nhanh_linh_hoat: {
    id: 'suc_nhanh_linh_hoat',
    motorFocus: 'tần số bước chạy, tốc độ phản xạ và sự linh hoạt đổi hướng',
    safetyBreathCue: 'đánh tay dọc thân, giữ khoảng cách đường chạy và đi lại thả lỏng hít thở sâu sau lượt',
    studentSelfMonitor: 'biết điều chỉnh nhịp bước nhanh gọn, không chen lấn và chủ động hồi phục hơi thở sau lượt chạy',
    qualitiesCue: 'tác phong nhanh nhẹn, kỷ luật đường chạy và tinh thần nỗ lực'
  },
  suc_ben_dieu_hoa: {
    id: 'suc_ben_dieu_hoa',
    motorFocus: 'sức bền tim mạch, độ dẻo dai và khả năng duy trì nhịp độ ổn định',
    safetyBreathCue: 'phân phối sức đều ngay từ đầu, kết hợp nhịp hít sâu – thở đều theo bước',
    studentSelfMonitor: 'biết lắng nghe nhịp tim – hơi thở của cơ thể để phân phối sức bền vừa phải không gắng quá sức',
    qualitiesCue: 'tính bền bỉ, tự giác chăm sóc sức khỏe và ý chí kiên trì'
  }
};

export function detectMovementCompetencyProfile(text: string = '', topic: string = ''): MovementCompetencyProfile {
  const lower = (text || '').toLowerCase();
  const topicLower = (topic || '').toLowerCase();

  // Explicit topic domain signals (from PPCT / SGV / lesson metadata) take highest priority
  const topicIsSwim = /\bbơi\b|bơi lội/i.test(topicLower);
  const topicIsBasketball = /bóng rổ|thể thao tự chọn/i.test(topicLower) && !topicIsSwim;
  const topicIsBasicPosture =
    /chủ đề\s*3\b|tư thế\s*(?:và\s*k[ĩỹ]\s*năng\s*)?vận động cơ bản|k[ĩỹ]\s*năng\s*vận động cơ bản/i.test(topicLower);
  const topicIsCalisthenics =
    !topicIsBasicPosture &&
    /chủ đề\s*2\b|bài tập thể dục|bài thể dục/i.test(topicLower);
  const topicIsDhdn =
    !topicIsBasicPosture &&
    !topicIsCalisthenics &&
    /chủ đề\s*1\b|đội hình\s*đội ngũ/i.test(topicLower);

  // Strong in-text signals for Chủ đề 3 (Tư thế và kĩ năng vận động cơ bản)
  // Must be checked BEFORE generic "động tác tay / động tác chân" because SGV G1 Chủ đề 3
  // uses phrases like "Bài tập phối hợp các động tác tay/chân" & "Vận động của tay/chân".
  const textIsBasicPosture =
    /chủ đề\s*3\b|tư thế\s*(?:và\s*k[ĩỹ]\s*năng\s*)?vận động cơ bản|tư thế\s*cơ bản\s*(?:của\s*)?(?:đầu|cổ|tay|chân|thân|cơ thể|quỳ|ngồi)?|vận động\s*(?:cơ bản\s*)?của\s*(?:đầu|cổ|tay|chân|thân|cơ thể)|vận động phối hợp của cơ thể|phối hợp các tư thế|bài tập phối hợp các động tác\s*(?:tay|chân|đầu|cơ thể)|tư thế\s*(?:quỳ|ngồi)|quỳ cao|quỳ thấp|ngồi xổm|ngồi kiễng gót|đứng đưa\s*(?:một|hai)\s*chân|đưa hai tay ra trước|đưa hai tay sang ngang|đưa hai tay lên cao|đi theo vạch kẻ|đi vượt qua chướng ngại vật/i.test(
      lower
    );

  if (topicIsSwim || /\bbơi\b|trườn sấp|trong nước|thành bể|nhịn thở|lướt nước|đập chân dưới nước/i.test(lower)) {
    return MOVEMENT_PROFILES.boi_loi;
  }
  if (topicIsBasketball || /bóng rổ|dẫn bóng|ném rổ|chuyền bóng|bắt bóng|bổ trợ với bóng|làm quen với bóng/i.test(lower)) {
    return MOVEMENT_PROFILES.bong_ro;
  }

  // HARD BARRIER for Chủ đề 3: never return Chủ đề 2 calisthenics profiles (td_cac_dong_tac / td_vuon_tho_dieu_hoa / td_dung_cu)
  if (topicIsBasicPosture || (textIsBasicPosture && !topicIsCalisthenics)) {
    if (/đầu,\s*cổ|cúi đầu|ngửa đầu|nghiêng đầu|quay đầu|xoay đầu/i.test(lower)) {
      return MOVEMENT_PROFILES.dau_co;
    }
    if (/lộn xuôi|lộn ngược|nhào lộn|cuộn người|lộn trước/i.test(lower)) {
      return MOVEMENT_PROFILES.lon_xuoi;
    }
    if (/lăn phải|lăn trái|nửa vòng|k[ĩỹ]\s*năng lăn|lăn dọc/i.test(lower)) {
      return MOVEMENT_PROFILES.lan_xoay_than;
    }
    if (/vượt qua chướng ngại vật|vượt chướng ngại vật|chướng ngại vật|trườn|bò qua/i.test(lower)) {
      return MOVEMENT_PROFILES.vuot_chuong_ngai;
    }
    if (/nhảy dây|bật nhảy|bật xa|bật cao|lò cò/i.test(lower)) {
      return MOVEMENT_PROFILES.bat_nhay_day;
    }
    if (/chạy đổi hướng|dích dắc|chạy nhanh|đi nhanh chuyển sang chạy|chạy con thoi|đi thường|đi kiễng gót|đi theo vạch kẻ|di chuyển/i.test(lower)) {
      return MOVEMENT_PROFILES.di_chay_doi_huong;
    }
    if (/vận động\s*(?:cơ bản\s*)?của\s*tay|tư thế.*của\s*tay|động tác tay|đưa.*tay|dang tay|gập khuỷu|xoay vai/i.test(lower)) {
      return MOVEMENT_PROFILES.tay;
    }
    if (/vận động\s*(?:cơ bản\s*)?của\s*chân|tư thế.*của\s*chân|động tác chân|kiễng gót|khuỵu gối|co gối|đá lăng|bước chân|quỳ|ngồi/i.test(lower)) {
      return MOVEMENT_PROFILES.chan;
    }
    if (/phối hợp của cơ thể|phối hợp vận động|phối hợp các tư thế|thăng bằng/i.test(lower)) {
      return MOVEMENT_PROFILES.phoi_hop_than;
    }
    return MOVEMENT_PROFILES.phoi_hop_than;
  }

  // HARD BARRIER for Chủ đề 2: Bài tập thể dục (8-beat calisthenics / hoops / sticks)
  if (topicIsCalisthenics) {
    if (/với vòng|với gậy|với cờ|với hoa/i.test(lower)) {
      return MOVEMENT_PROFILES.td_dung_cu;
    }
    if (/vươn thở|điều hoà|điều hòa/i.test(lower) && !/động tác tay|động tác chân|động tác nhảy|động tác bụng|động tác lưng/i.test(lower)) {
      return MOVEMENT_PROFILES.td_vuon_tho_dieu_hoa;
    }
    return MOVEMENT_PROFILES.td_cac_dong_tac;
  }

  // HARD BARRIER for Chủ đề 1: Đội hình đội ngũ
  if (topicIsDhdn) {
    if (/quay trái|quay phải|quay sau|đứng nghiêm|đứng nghỉ|giậm chân|đi đều|đổi chân khi đi đều/i.test(lower)) {
      return MOVEMENT_PROFILES.dhdn_quay_di_deu;
    }
    return MOVEMENT_PROFILES.dhdn_hang_ngu;
  }

  // Fallback content-only detection when no explicit topic is provided
  if (/đầu,\s*cổ|cúi đầu|ngửa đầu|nghiêng đầu|quay đầu|xoay đầu/i.test(lower)) {
    return MOVEMENT_PROFILES.dau_co;
  }
  if (/lộn xuôi|lộn ngược|nhào lộn|cuộn người|lộn trước/i.test(lower)) {
    return MOVEMENT_PROFILES.lon_xuoi;
  }
  if (/lăn phải|lăn trái|nửa vòng|kĩ năng lăn|kỹ năng lăn|lăn dọc/i.test(lower)) {
    return MOVEMENT_PROFILES.lan_xoay_than;
  }
  if (/vượt qua chướng ngại vật|vượt chướng ngại vật|chướng ngại vật|trườn|bò qua/i.test(lower)) {
    return MOVEMENT_PROFILES.vuot_chuong_ngai;
  }
  if (/với vòng|với gậy|với cờ|với hoa/i.test(lower)) {
    return MOVEMENT_PROFILES.td_dung_cu;
  }
  if (/vươn thở|điều hoà|điều hòa/i.test(lower) && !/động tác tay|động tác chân|động tác nhảy|động tác bụng|động tác lưng/i.test(lower)) {
    return MOVEMENT_PROFILES.td_vuon_tho_dieu_hoa;
  }
  if (/bài thể dục|bài tập thể dục|động tác vươn thở|động tác tay|động tác chân|động tác lườn|động tác bụng|động tác vặn mình|động tác lưng bụng|động tác toàn thân|động tác nhảy|động tác phối hợp/i.test(lower)) {
    return MOVEMENT_PROFILES.td_cac_dong_tac;
  }
  if (/quay trái|quay phải|quay sau|đứng nghiêm|đứng nghỉ|giậm chân|đi đều|đổi chân khi đi đều/i.test(lower)) {
    return MOVEMENT_PROFILES.dhdn_quay_di_deu;
  }
  if (/tập hợp|dóng hàng|điểm số|dàn hàng|dồn hàng|biến đổi đội hình|đội hình|đội ngũ|hàng dọc|hàng ngang|vòng tròn/i.test(lower)) {
    return MOVEMENT_PROFILES.dhdn_hang_ngu;
  }
  if (/nhảy dây|bật nhảy|bật xa|bật cao|lò cò/i.test(lower)) {
    return MOVEMENT_PROFILES.bat_nhay_day;
  }
  if (/chạy đổi hướng|dích dắc|chạy nhanh|đi nhanh chuyển sang chạy|chạy con thoi|đi thường|đi kiễng gót/i.test(lower)) {
    return MOVEMENT_PROFILES.di_chay_doi_huong;
  }
  if (/vận động của tay|đưa tay|dang tay|gập khuỷu|xoay vai/i.test(lower)) {
    return MOVEMENT_PROFILES.tay;
  }
  if (/vận động của chân|kiễng gót|khuỵu gối|co gối|đá lăng|bước chân/i.test(lower)) {
    return MOVEMENT_PROFILES.chan;
  }
  if (/phối hợp của cơ thể|phối hợp vận động|thăng bằng/i.test(lower)) {
    return MOVEMENT_PROFILES.phoi_hop_than;
  }
  return MOVEMENT_PROFILES.general_motor;
}

export function detectGameCompetencyProfile(text: string = ''): GameCompetencyProfile {
  const lower = (text || '').toLowerCase();
  if (/lộn cầu vồng|dung dăng|mèo đuổi chuột|kết bạn|kéo cưa|chi chi chành chành|tập tầm vông|oẳn tù tì|vòng tròn|bịt mắt|rồng rắn|cặp đôi|nắm tay/i.test(lower)) {
    return GAME_PROFILES.dong_dao_nhip_dieu;
  }
  if (/hiệu lệnh|chỉ huy|đèn xanh|chim bay|cò bay|nhanh lên bạn ơi|tìm người|đứng ngồi theo lệnh|làm ngược/i.test(lower)) {
    return GAME_PROFILES.hieu_lenh_phan_xa;
  }
  if (/bóng|ném|chuyền|dẫn bóng|rổ|trúng đích/i.test(lower)) {
    return GAME_PROFILES.bong_nem_dich;
  }
  if (/nhảy|bật|lò cò|ếch|thỏ|nhảy ô|dây/i.test(lower)) {
    return GAME_PROFILES.bat_nhay_thang_bang;
  }
  if (/tiếp sức|chạy|đua|chuyển đồ|vượt|con thoi|tốc độ/i.test(lower)) {
    return GAME_PROFILES.tiep_suc_toc_do;
  }
  return GAME_PROFILES.general_game;
}

export function detectFitnessCompetencyProfile(text: string = ''): FitnessCompetencyProfile {
  const lower = (text || '').toLowerCase();
  if (/chống tay|chống đẩy|gập bụng|kéo tay|cõng/i.test(lower)) {
    return FITNESS_PROFILES.suc_manh_tay_than;
  }
  if (/bật|nhảy|lò cò|ngồi xuống|đứng lên|đá lăng/i.test(lower)) {
    return FITNESS_PROFILES.suc_manh_chan_bat;
  }
  if (/con thoi|dích dắc|chạy nhanh|tăng tốc|bước nhỏ|nâng cao đùi|gót chạm mông|lăng gót/i.test(lower)) {
    return FITNESS_PROFILES.suc_nhanh_linh_hoat;
  }
  return FITNESS_PROFILES.suc_ben_dieu_hoa;
}

export interface CompetencyTextParams {
  role: LessonRowPedagogicalRole;
  phase: LessonRowPhase;
  content: string;
  grade?: number;
  gradeBand: GradeBand;
  movementFocus: string;
  reviewFocus: string;
  gameName: string;
  topic?: string;
}

function detectReviewStage(content: string, phase: LessonRowPhase): 1 | 2 | 3 {
  if (phase !== 'review_consolidate') return 1;
  const c = (content || '').toLowerCase();
  if (/trình diễn\s*&\s*tự đánh giá|ôn nâng cao|đánh giá chéo|tốc độ chuẩn/i.test(c)) return 3;
  if (/ghép nối\s*&\s*nâng nhịp|ghép nối liên hoàn|phối hợp nhịp điệu/i.test(c)) return 2;
  return 1;
}

/**
 * Deterministic 0..3 style selector so active-learning qualities (tự tin, đóng góp ý kiến,
 * công nhận/khen thưởng, lựa chọn phương án tổ chức/đội hình/phân công, gắn kết) appear
 * naturally and selectively across lessons/activities rather than forced mechanically in every row.
 */
function pickNaturalActivityVariant(seed: string): number {
  let h = 0;
  for (let i = 0; i < seed.length; i++) {
    h = ((h << 5) - h + seed.charCodeAt(i)) | 0;
  }
  return Math.abs(h) % 4;
}

/**
 * Generates movement-specific, grade-calibrated, concise Teacher Activity (Cột 3).
 * Strictly pure teacher actions (ZERO HS/GV references, ZERO "Bước 1 / Lần 1", ZERO explicit "6C" tags).
 */
export function generateCompetencyDrivenTeacherText(params: CompetencyTextParams): string {
  const { role, phase, content, grade, gradeBand, movementFocus, reviewFocus, gameName, topic } = params;
  const c = (content || '').toLowerCase();
  const mp = detectMovementCompetencyProfile(content, topic);
  const gp = detectGameCompetencyProfile(gameName || content);
  const fp = detectFitnessCompetencyProfile(content);
  const mv = movementFocus || 'động tác trọng tâm';
  const gm = gameName ? `"${gameName}"` : 'trò chơi';
  const gradeLabel = gradeBand === 'k1' ? 'Lớp 1' : gradeBand === 'k23' ? `Lớp ${grade || '2–3'}` : `Lớp ${grade || '4–5'}`;
  const reviewStage = detectReviewStage(content, phase);
  const v = pickNaturalActivityVariant(`${role}|${phase}|${mv}|${gm}|${content.slice(0, 80)}`);

  const isRepeatGame =
    phase === 'review_consolidate' ||
    phase === 'synthesis_assessment' ||
    phase === 'new_and_review' ||
    /như tiết 1|như tiết trước|\(tiết\s*[2-9]/i.test(c);

  if (role === 'opening') {
    const hasWarmup = c.includes('1.2.') || c.includes('khởi động');
    const hasGame = c.includes('1.3.') || c.includes('trò chơi');
    const greetCue =
      v === 0
        ? 'phổ biến ngắn gọn mục tiêu tiết học, tạo không khí vui vẻ'
        : v === 1
        ? 'hỏi thăm sức khỏe, thống nhất nhanh vị trí đội hình'
        : v === 2
        ? 'trao đổi nhanh mục tiêu bài học, khích lệ tinh thần tự tin'
        : 'giao lưu ngắn đầu giờ, khơi gợi hứng thú vận động';

    if (hasWarmup && hasGame) {
      const gameTeacherLine = isRepeatGame
        ? `- Nhắc nhanh luật, an toàn ${gm}, tổ chức chơi ôn luyện sôi nổi và kịp thời cổ vũ.`
        : `- Phổ biến ngắn luật ${gm}, tổ chức chơi thử ngay và kịp thời cổ vũ, khen ngợi.`;
      return [
        `- Nhận lớp, kiểm tra sức khỏe – sân bãi; ${greetCue}.`,
        `- Điều hành khởi động xoay kỹ các khớp vừa sức, bảo đảm an toàn.`,
        gameTeacherLine
      ].join('\n');
    }
    if (hasWarmup) {
      return [
        `- Nhận lớp, kiểm tra sức khỏe – sân bãi; ${greetCue}.`,
        `- Điều hành xoay các khớp nhịp nhàng, điều chỉnh biên độ phù hợp thể trạng.`
      ].join('\n');
    }
    return [
      `- Nhận lớp, kiểm tra sĩ số – trang phục – sân bãi; ${greetCue}.`
    ].join('\n');
  }

  if (role === 'warmup_sub') {
    return [
      `- Điều hành khởi động trực quan, ưu tiên làm nóng nhóm cơ – khớp của bài.`,
      `- Quan sát nhắc giãn cách an toàn, điều chỉnh biên độ vừa sức.`
    ].join('\n');
  }

  if (role === 'warmup_game') {
    if (isRepeatGame) {
      return [
        `- Nhắc nhanh luật, an toàn ${gm} và tổ chức chơi ôn luyện ngay.`,
        `- Quan sát nâng nhịp độ phản xạ, cổ vũ và khen ngợi sự nhiệt tình.`
      ].join('\n');
    }
    const gameRoleCue =
      v % 2 === 0
        ? `tổ chức chơi thử ngay, khích lệ cả lớp cổ vũ hào hứng.`
        : `giao vai trò quản trò hoặc phân công chuẩn bị khi đã quen luật, khen ngợi sự nhiệt tình.`;
    return [
      `- Phổ biến ngắn gọn luật ${gm} và nhắc an toàn sân tập.`,
      `- ${gameRoleCue.charAt(0).toUpperCase() + gameRoleCue.slice(1)}`
    ].join('\n');
  }

  if (role === 'knowledge') {
    if (phase === 'assessment') {
      return [
        `- Nêu ngắn gọn nội dung, yêu cầu an toàn và tiêu chí đánh giá (CHT – HT – HTT).`,
        `- Nhắc trọng tâm (${mp.bodyControlCue}), động viên tâm thế bình tĩnh, tự tin.`
      ].join('\n');
    }

    const obsCue =
      v === 1
        ? `cho quan sát tranh SGK, trao đổi ngắn cách thực hiện rồi thị phạm rõ ${mp.bodyControlCue}`
        : v === 2
        ? `thị phạm trực quan, phân tích gọn ${mp.bodyControlCue} và mời đóng góp ý kiến nhận xét`
        : `cho quan sát tranh SGK, thị phạm mẫu chậm và nhấn mạnh trọng tâm ${mp.bodyControlCue}`;

    if (phase === 'new_and_review') {
      const revPart = reviewFocus ? ` (${reviewFocus})` : '';
      return [
        `- Ôn nhanh động tác cũ${revPart}; ${obsCue} cho ${mv}.`,
        `- Quan sát sửa lỗi ${mp.typicalErrorCue}, ghi nhận kịp thời sự tiến bộ bước đầu.`
      ].join('\n');
    }
    if (phase === 'review_consolidate') {
      if (reviewStage === 2) {
        return [
          `- Nhắc ngắn gọn điểm chuyển nhịp ghép liên hoàn ${mv} (${mp.bodyControlCue}).`,
          `- Gợi mở chọn nhịp ghép phù hợp và tuyên dương những nhóm phối hợp đều.`
        ].join('\n');
      }
      if (reviewStage === 3) {
        return [
          `- Nêu gọn tiêu chí chất lượng ${mv}, định hướng tự soi lỗi ${mp.typicalErrorCue}.`,
          `- Mời đóng góp ý kiến nhận xét bạn và ghi nhận tiến bộ rõ nét.`
        ].join('\n');
      }
      return [
        `- Nhắc ngắn gọn trọng tâm ôn tập ${mv} và lỗi sai cần khắc phục (${mp.typicalErrorCue}).`,
        `- Kèm sát nhóm còn chậm, chuyển nhanh sang luyện tập để tăng thời lượng vận động.`
      ].join('\n');
    }
    if (phase === 'synthesis_assessment') {
      return [
        `- Hệ thống ngắn gọn toàn bài ${mv} và tiêu chí đánh giá theo TT27.`,
        `- Nhắc sửa lỗi ${mp.typicalErrorCue}, công nhận nỗ lực hoàn thiện của từng cá nhân.`
      ].join('\n');
    }

    const secondLine =
      v === 0
        ? `- Cho tập mô phỏng chậm, kèm sửa lỗi ${mp.typicalErrorCue} và khích lệ sự tự tin.`
        : v === 1
        ? `- Cho chọn tốc độ tập thử phù hợp, quan sát chỉnh lỗi ${mp.typicalErrorCue}.`
        : v === 2
        ? `- Khuyến khích mạnh dạn làm mẫu thử, góp ý nhẹ nhàng lỗi ${mp.typicalErrorCue} và khen kịp thời.`
        : `- Quan sát sửa kịp thời lỗi ${mp.typicalErrorCue}, chuyển nhanh sang luyện tập để tăng thời lượng vận động.`;

    return [`- Giới thiệu ${mv}; ${obsCue}.`, secondLine].join('\n');
  }

  if (role === 'practice_31') {
    if (mp.id === 'lon_xuoi') {
      return [
        `- Tổ chức xếp 4 hàng dọc trước 4 làn nệm/thảm an toàn, cho từng bạn luân phiên thực hiện ${mv} theo hiệu lệnh; trực tiếp đứng cạnh nệm hỗ trợ bảo hiểm cổ – vai.`,
        `- Kèm sửa kịp thời lỗi ${mp.typicalErrorCue}; tuyệt đối không cho lộn đồng loạt khi chưa có hiệu lệnh bảo đảm an toàn.`
      ].join('\n');
    }
    if (phase === 'assessment') {
      return [
        `- Điều hành ôn nhẹ cảm giác ${mp.bodyControlCue}, giữ trật tự và an toàn.`,
        `- Động viên tinh thần bình tĩnh, tự tin trước lượt đánh giá.`
      ].join('\n');
    }
    if (phase === 'review_consolidate' && reviewStage === 2) {
      return [
        `- Hô nhịp ngắn gọn điều hành ghép liên hoàn ${mv}, tăng dần quyền tự quản nhịp hô.`,
        `- Chỉnh nhanh lỗi (${mp.typicalErrorCue}) và tuyên dương nhóm tập đều.`
      ].join('\n');
    }
    if (phase === 'review_consolidate' && reviewStage === 3) {
      return [
        `- Điều hành tổng duyệt đồng loạt ${mv} ở tốc độ chuẩn, bảo đảm thời lượng vận động.`,
        `- Gợi mở tự rà lỗi nhỏ (${mp.typicalErrorCue}), ghi nhận sự đồng đều của cả lớp.`
      ].join('\n');
    }
    const followLine =
      v === 0
        ? `- Quan sát chỉnh nhanh lỗi ${mp.typicalErrorCue}, giữ nhịp tập liên tục.`
        : v === 1
        ? `- Chỉnh kịp thời lỗi ${mp.typicalErrorCue}, khen ngợi kịp thời các hàng tập đúng nhịp.`
        : `- Bao quát lớp, kèm sửa lỗi ${mp.typicalErrorCue} và khuyến khích tinh thần tự tin, dứt khoát.`;
    return [`- Hô nhịp rõ, ngắn gọn điều hành tập đồng loạt ${mv}.`, followLine].join('\n');
  }

  if (role === 'practice_32') {
    if (phase === 'assessment') {
      return [
        `- Điều hành từng tổ kiểm tra an toàn, đánh giá công bằng 3 mức (CHT – HT – HTT) theo TT27.`,
        `- Công nhận nỗ lực và khen thưởng kịp thời những tiến bộ nổi bật.`
      ].join('\n');
    }
    const orgHint =
      gradeBand === 'k1'
        ? 'phân khu vực an toàn, bố trí xen kẽ bạn tập tốt hỗ trợ bạn'
        : v === 1
        ? 'để các tổ tự lựa chọn phương án sắp xếp đội hình, phân công tổ trưởng và nhiệm vụ tập luyện'
        : v === 2
        ? 'giao các tổ chủ động phân công điều hành, luân phiên quan sát và đóng góp ý kiến cho nhau'
        : 'phân khu vực hợp lý, bố trí hỗ trợ xen kẽ và phát huy vai trò tự quản của tổ';

    if (phase === 'review_consolidate' && reviewStage === 2) {
      return [
        `- Tổ chức tập ghép ${mv} theo tổ (${orgHint}).`,
        `- Kèm nhóm CHT, gợi ý mức nâng cao cho nhóm HT/HTT và tuyên dương tổ phối hợp ăn ý.`
      ].join('\n');
    }
    if (phase === 'review_consolidate' && reviewStage === 3) {
      return [
        `- Tổ chức trình diễn thi đua ${mv} giữa các tổ, mời đại diện các tổ đóng góp nhận xét công bằng.`,
        `- Động viên nhóm CHT, công nhận và khen thưởng nhóm HT – HTT.`
      ].join('\n');
    }
    return [
      `- Tổ chức tập tổ/nhóm ${mv} (${orgHint}).`,
      `- Kèm sửa lỗi ${mp.typicalErrorCue} nhóm CHT, giao thử thách phù hợp nhóm HT/HTT và ghi nhận tiến bộ.`
    ].join('\n');
  }

  if (role === 'practice_33') {
    if (phase === 'assessment') {
      return [
        `- Tổ chức kiểm tra bổ sung thân thiện theo TT27, tạo tâm lý thoải mái.`,
        `- Ghi nhận kịp thời sự cố gắng cải thiện của từng cá nhân.`
      ].join('\n');
    }
    if (phase === 'review_consolidate' && reviewStage === 2) {
      return [
        `- Tổ chức cặp đôi kiểm tra chéo nhịp nối ${mv}, khuyến khích đóng góp ý kiến sửa lỗi cho bạn.`,
        `- Hỗ trợ trực tiếp các cặp còn vướng, khen ngợi tinh thần hợp tác.`
      ].join('\n');
    }
    if (phase === 'review_consolidate' && reviewStage === 3) {
      return [
        `- Cho tự chọn nội dung cần hoàn thiện ${mv} (cặp đôi/cá nhân) đối chiếu CHT – HT – HTT.`,
        `- Kèm riêng theo nhu cầu và công nhận tiến bộ thực chất.`
      ].join('\n');
    }
    const pairLine =
      v === 1
        ? `- Cho cặp đôi tự chọn vị trí và tốc độ tập vừa sức, trao đổi cách thực hiện hiệu quả.`
        : `- Cho tập cặp đôi/cá nhân ${mv}, gợi mở góp ý sửa lỗi (${mp.typicalErrorCue}) và kịp thời khen ngợi sự tiến bộ.`;
    return [
      pairLine,
      `- Quan sát hỗ trợ riêng những cá nhân còn lúng túng để nâng cao sự tự tin.`
    ].join('\n');
  }

  if (role === 'practice_game') {
    if (isRepeatGame) {
      return [
        `- Nhắc nhanh luật, quy tắc an toàn ${gm} và tổ chức chơi thi đua ngay theo tổ/nhóm.`,
        `- Điều hành công bằng, nâng nhịp độ chơi; tuyên dương đội chơi tốt và động viên tinh thần nỗ lực.`
      ].join('\n');
    }
    const gameOrg =
      v === 1
        ? `để các đội tự bàn bạc phân công vị trí, lựa chọn chiến thuật và cử bạn hỗ trợ trọng tài/xếp dụng cụ`
        : v === 2
        ? `phổ biến ngắn gọn luật, tổ chức chơi thử ngay và khuyến khích đóng góp ý kiến sau lượt chơi`
        : `phổ biến ngắn gọn luật, tổ chức chơi thử ngay để tăng thời lượng vận động`;
    return [
      `- Giới thiệu ${gm}; ${gameOrg}.`,
      `- Điều hành công bằng, cùng cổ vũ hào hứng; tuyên dương đội chơi tốt và động viên tinh thần nỗ lực của mọi đội.`
    ].join('\n');
  }

  if (role === 'fitness') {
    const fitLine =
      v === 1
        ? `- Phân hóa ${gradeLabel}: cho tự chọn mức nhịp phù hợp thể lực (CHT giảm nhịp đúng tư thế, HT chuẩn, HTT nâng biên độ), khen sự bền bỉ.`
        : `- Điều chỉnh lượng vận động phù hợp thể trạng ${gradeLabel} (CHT/HT/HTT), động viên hoàn thành bài tập an toàn.`;
    return [
      `- Thị phạm ngắn gọn tư thế chuẩn (${fp.motorFocus}) và nhắc an toàn (${fp.safetyBreathCue}).`,
      fitLine
    ].join('\n');
  }

  if (role === 'cooldown') {
    return [
      `- Điều hành thả lỏng nhẹ nhàng, hít thở sâu giúp cơ thể hồi phục.`,
      `- Gợi mở cảm nhận sự thoải mái sau vận động.`
    ].join('\n');
  }

  if (role === 'dismissal') {
    return [
      `- Mời tự nhận xét và đóng góp ý kiến khen bạn tiến bộ; đánh giá TT27 (CHT – HT – HTT).`,
      `- Nhắc vệ sinh cá nhân, thu dọn dụng cụ và xuống lớp.`
    ].join('\n');
  }

  const isMergedEnd = c.includes('4.1.') || c.includes('hồi tĩnh');
  const isRepeatApp = phase === 'review_consolidate' || phase === 'synthesis_assessment' || /tiếp tục vận dụng|như hướng dẫn tiết 1/i.test(c);
  if (isMergedEnd) {
    return [
      `- Điều hành thả lỏng toàn thân, hít thở sâu hồi phục thể lực.`,
      isRepeatApp
        ? `- Nhắc tiếp tục tự tập luyện ngoài giờ và vận dụng vào sinh hoạt hằng ngày.`
        : `- Gợi mở liên hệ thực tế (${mp.realLifeTransfer}) và tự chọn thời điểm rèn luyện thêm ngoài giờ.`,
      `- Mời nhận xét, tuyên dương khen thưởng tiến bộ theo TT27; nhắc thu dụng cụ và xuống lớp.`
    ].join('\n');
  }
  return [
    isRepeatApp
      ? `- Nhắc tiếp tục duy trì tự tập luyện hằng ngày và sinh hoạt tập thể.`
      : `- Gợi mở vận dụng thực tế (${mp.realLifeTransfer}) và chọn cách tự tập phù hợp ngoài giờ.`,
    `- Mời nhận xét, tuyên dương khen thưởng nỗ lực theo TT27; nhắc thu dụng cụ và xuống lớp.`
  ].join('\n');
}

/**
 * Generates movement-specific, concise, differentiated Student Activity (Cột 4).
 * Weaves confidence, contribution, recognition, formation/role choice, and connection naturally
 * without any explicit "6C" labels. Strictly ZERO "GV / giáo viên / thầy cô".
 */
export function generateCompetencyDrivenStudentText(params: CompetencyTextParams): string {
  const { role, phase, content, gradeBand, movementFocus, gameName, topic } = params;
  const c = (content || '').toLowerCase();
  const mp = detectMovementCompetencyProfile(content, topic);
  const gp = detectGameCompetencyProfile(gameName || content);
  const fp = detectFitnessCompetencyProfile(content);
  const mv = movementFocus || 'động tác trọng tâm';
  const gm = gameName ? `"${gameName}"` : 'trò chơi';
  const reviewStage = detectReviewStage(content, phase);
  const v = pickNaturalActivityVariant(`${role}|${phase}|${mv}|${gm}|${content.slice(0, 80)}`);

  const isRepeatGame =
    phase === 'review_consolidate' ||
    phase === 'synthesis_assessment' ||
    phase === 'new_and_review' ||
    /như tiết 1|như tiết trước|\(tiết\s*[2-9]/i.test(c);

  if (role === 'opening') {
    const hasWarmup = c.includes('1.2.') || c.includes('khởi động');
    const hasGame = c.includes('1.3.') || c.includes('trò chơi');
    const openingSkill =
      gradeBand === 'k1'
        ? 'xếp hàng nhanh, hào hứng hòa nhập'
        : gradeBand === 'k23'
        ? 'dóng hàng thẳng, chủ động chia sẻ tình trạng sức khỏe'
        : 'tự quản hàng ngũ nhanh, xác định rõ mục tiêu tiết học';

    if (hasWarmup && hasGame) {
      const gameStudentLine = isRepeatGame
        ? `- Nhớ lại luật ${gm}, vào đội hình chơi ôn luyện ngay; rèn ${gp.gameSkillCue} và ${gp.gameQualityCue}.`
        : `- Chơi thử nắm nhanh luật ${gm}; rèn ${gp.gameSkillCue} và ${gp.gameQualityCue}.`;
      return [
        `- Tập trung 4 hàng ngang, báo cáo sĩ số; ${openingSkill}.`,
        `- Giãn cách xoay kỹ các khớp vừa sức, bảo đảm an toàn.`,
        gameStudentLine
      ].join('\n');
    }
    if (hasWarmup) {
      return [
        `- Tập trung 4 hàng ngang, báo cáo sĩ số; ${openingSkill}.`,
        `- Giãn cách xoay kỹ các khớp vừa sức, giữ kỷ luật và an toàn.`
      ].join('\n');
    }
    return [
      `- Tập trung 4 hàng ngang, báo cáo sĩ số; ${openingSkill}, tâm thế thoải mái, tự tin.`
    ].join('\n');
  }

  if (role === 'warmup_sub') {
    return [
      `- Giãn cách 4 hàng so le, xoay kỹ các khớp đều nhịp và vừa sức.`,
      `- Rèn ý thức làm nóng cơ thể, phòng tránh chấn thương.`
    ].join('\n');
  }

  if (role === 'warmup_game') {
    if (isRepeatGame) {
      return [
        `- Nhớ lại luật ${gm}, nhanh chóng vào đội hình chơi ôn luyện an toàn.`,
        `- Rèn ${gp.gameSkillCue}, ${gp.gameQualityCue} và nhiệt tình cổ vũ bạn.`
      ].join('\n');
    }
    const extraCue =
      v % 2 === 0
        ? `nhiệt tình cổ vũ bạn.`
        : `mạnh dạn nhận vai quản trò hoặc hỗ trợ chuẩn bị khi đã quen luật.`;
    return [
      `- Nắm nhanh luật ${gm}, chơi thử và vào đội hình an toàn.`,
      `- Rèn ${gp.gameSkillCue}, ${gp.gameQualityCue} và ${extraCue}`
    ].join('\n');
  }

  if (role === 'knowledge') {
    if (phase === 'assessment') {
      return [
        `- Nắm rõ yêu cầu (${mp.bodyControlCue}) và tiêu chí tự đánh giá.`,
        `- Ôn nhẹ cảm giác động tác; giữ tâm lý bình tĩnh, tự tin và trung thực.`
      ].join('\n');
    }

    const obsPrefix =
      phase === 'new_and_review'
        ? `Ôn nhanh bài cũ, quan sát tranh SGK và động tác mẫu ${mv}`
        : phase === 'review_consolidate'
        ? reviewStage === 2
          ? `Quan sát mẫu ghép nối ${mv}, cảm nhận nhịp chuyển mượt`
          : reviewStage === 3
          ? `Đối chiếu mẫu chuẩn ${mv} với tiêu chí để tự soi lỗi`
          : `Quan sát mẫu chậm ${mv}, tự nhận diện lỗi ${mp.typicalErrorCue}`
        : v === 1
        ? `Quan sát tranh SGK, chủ động thử làm bước đầu rồi đối chiếu mẫu ${mv}`
        : `Quan sát tranh SGK và động tác mẫu ${mv}`;

    const actCue =
      gradeBand === 'k1'
        ? 'mạnh dạn thử làm chậm không ngại sai'
        : v === 2
        ? 'mạnh dạn thử động tác, đóng góp ý kiến nhận xét bạn'
        : 'thực hành bước đầu, chia sẻ cách làm đúng và hỏi khi chưa rõ';

    return [
      `- ${obsPrefix}; ${mp.whatStudentsLearn}.`,
      `- Thực hành làm quen (${actCue}); rèn ${mp.skillsCue}; hình thành ${mp.qualitiesCue}.`
    ].join('\n');
  }

  if (role === 'practice_31') {
    if (mp.id === 'lon_xuoi') {
      return [
        `- Xếp 4 hàng dọc ngay ngắn trước 4 làn nệm, lần lượt từng bạn thực hiện ${mv} theo hiệu lệnh và quay về cuối hàng an toàn.`,
        `- Chủ động thu cằm sát ngực, tự chỉnh lỗi (${mp.typicalErrorCue}); rèn ${mp.skillsCue}; hình thành ${mp.qualitiesCue}.`
      ].join('\n');
    }
    if (phase === 'assessment') {
      return [
        `- Giữ trật tự, ôn nhẹ cảm giác ${mp.bodyControlCue} trước lượt đánh giá.`,
        `- Tự giác, kỷ luật, bình tĩnh và tự tin.`
      ].join('\n');
    }
    if (phase === 'review_consolidate' && reviewStage === 2) {
      return [
        `- Tập trung ghép liên hoàn ${mv} đều nhịp cùng cả lớp, tận dụng tốt thời gian vận động.`,
        `- Tự chỉnh khi lệch nhịp; rèn ${mp.skillsCue}; hình thành ${mp.qualitiesCue}.`
      ].join('\n');
    }
    if (phase === 'review_consolidate' && reviewStage === 3) {
      return [
        `- Tổng duyệt đồng loạt ${mv} dứt khoát ở tốc độ chuẩn.`,
        `- Tự rà lỗi nhỏ (${mp.typicalErrorCue}), tự tin thể hiện và rèn ${mp.qualitiesCue}.`
      ].join('\n');
    }
    return [
      `- Giữ kỷ luật hàng ngũ, tập đồng loạt ${mv} tích cực, dứt khoát.`,
      `- Tự tin thử sức, tự chỉnh lỗi (${mp.typicalErrorCue}); rèn ${mp.skillsCue}; hình thành ${mp.qualitiesCue}.`
    ].join('\n');
  }

  if (role === 'practice_32') {
    if (phase === 'assessment') {
      return [
        `- Xếp hàng trật tự; tự tin thực hiện bài kiểm tra trung thực, đúng kỹ thuật.`,
        `- Cổ vũ bạn vui vẻ, tự đánh giá mức đạt được (CHT / HT / HTT).`
      ].join('\n');
    }
    const teamAction =
      gradeBand === 'k1'
        ? `Tập tổ ${mv}: xếp xen kẽ hỗ trợ nhau, cổ vũ bạn tập đúng nhịp`
        : v === 1
        ? `Tổ tự bàn bạc lựa chọn phương án sắp xếp đội hình, phân công tổ trưởng/nhiệm vụ để tập ${mv}`
        : v === 2
        ? `Tập nhóm ${mv}: chủ động phân công điều hành, đóng góp ý kiến sửa lỗi (${mp.typicalErrorCue}) cho bạn`
        : `Tổ tự quản tập ${mv}: hỗ trợ xen kẽ, tự chọn nhịp tập phù hợp và chia sẻ cách thực hiện hiệu quả`;

    if (phase === 'review_consolidate' && reviewStage === 2) {
      return [
        `- ${teamAction}.`,
        `- Phân hóa: CHT: ${mp.differentiation.cht}; HT: ${mp.differentiation.ht}; HTT: ${mp.differentiation.htt}.`
      ].join('\n');
    }
    if (phase === 'review_consolidate' && reviewStage === 3) {
      return [
        `- Tự tin trình diễn thi đua ${mv}, đóng góp ý kiến nhận xét công bằng và cổ vũ đội bạn.`,
        `- Phân hóa: CHT: ${mp.differentiation.cht}; HT: ${mp.differentiation.ht}; HTT: ${mp.differentiation.htt}.`
      ].join('\n');
    }
    return [
      `- ${teamAction}.`,
      `- Phân hóa: CHT: ${mp.differentiation.cht}; HT: ${mp.differentiation.ht}; HTT: ${mp.differentiation.htt}.`
    ].join('\n');
  }

  if (role === 'practice_33') {
    if (phase === 'assessment') {
      return [
        `- Tự tin tham gia kiểm tra bổ sung; các bạn thả lỏng nhẹ và cổ vũ nỗ lực.`,
        `- Rèn ý chí cầu tiến, trung thực và gắn kết.`
      ].join('\n');
    }
    if (phase === 'review_consolidate' && reviewStage === 2) {
      return [
        `- Cặp đôi ghép nối ${mv}, trao đổi kinh nghiệm và góp ý sửa lỗi cho nhau.`,
        `- Rèn hợp tác cặp đôi, tự tin và ${mp.qualitiesCue}.`
      ].join('\n');
    }
    if (phase === 'review_consolidate' && reviewStage === 3) {
      return [
        `- Tự chọn nội dung cần hoàn thiện ${mv} đối chiếu CHT – HT – HTT, mạnh dạn nhờ hỗ trợ.`,
        `- Rèn tự đánh giá trung thực, tự tin và ${mp.qualitiesCue}.`
      ].join('\n');
    }
    const pairAct =
      v === 1
        ? `Tập cặp đôi/cá nhân ${mv}: tự chọn tốc độ phù hợp, chia sẻ cách thực hiện hiệu quả`
        : `Tập cặp đôi/cá nhân ${mv}: quan sát, đóng góp ý kiến sửa lỗi (${mp.typicalErrorCue}) cho bạn`;
    return [
      `- ${pairAct}.`,
      `- Rèn năng lực tự sửa lỗi, gắn kết bạn bè và ${mp.qualitiesCue}.`
    ].join('\n');
  }

  if (role === 'practice_game') {
    if (isRepeatGame) {
      return [
        `- Nhớ lại luật ${gm}, nhanh chóng xếp đội hình, phối hợp chiến thuật thi đua; rèn ${gp.gameSkillCue}.`,
        `- Chấp hành luật an toàn, cổ vũ sôi nổi và động viên nhau cố gắng; ${gp.studentDiffCue}.`
      ].join('\n');
    }
    const teamChoice =
      v === 1
        ? `tự bầu đội trưởng, lựa chọn chiến thuật và phân công vị trí (chơi, xếp dụng cụ, trọng tài)`
        : `chơi thử nắm nhanh luật, chủ động phối hợp vị trí và đóng góp ý kiến chiến thuật`;
    return [
      `- Tham gia ${gm}: ${teamChoice}; rèn ${gp.gameSkillCue}.`,
      `- Cổ vũ sôi nổi, chúc mừng đội thắng và động viên nhau cố gắng; ${gp.studentDiffCue}.`
    ].join('\n');
  }

  if (role === 'fitness') {
    const choiceCue =
      v === 1
        ? `Tự chọn mức tập vừa sức: yếu giảm nhịp đúng tư thế, khá/tốt đủ chuẩn hoặc nâng biên độ`
        : `Tập vừa sức theo thể trạng (giảm nhịp khi mệt, giữ chuẩn tư thế hoặc nâng biên độ khi khỏe)`;
    return [
      `- Giãn cách tập (${fp.motorFocus}); ${fp.studentSelfMonitor}.`,
      `- ${choiceCue}; rèn ${fp.qualitiesCue}.`
    ].join('\n');
  }

  if (role === 'cooldown') {
    return [
      `- Giãn cách thả lỏng toàn thân, hít thở sâu cảm nhận nhịp tim dịu lại.`,
      `- Hình thành thói quen hồi tĩnh an toàn sau vận động.`
    ].join('\n');
  }

  if (role === 'dismissal') {
    return [
      `- Tự nhận xét tiến bộ, đóng góp ý kiến khen sự cố gắng của bạn vui vẻ.`,
      `- Thu dọn dụng cụ gọn gàng, giữ vệ sinh sân bãi.`
    ].join('\n');
  }

  const isMergedEnd = c.includes('4.1.') || c.includes('hồi tĩnh');
  const isRepeatApp = phase === 'review_consolidate' || phase === 'synthesis_assessment' || /tiếp tục vận dụng|như hướng dẫn tiết 1/i.test(c);
  if (isMergedEnd) {
    return [
      `- Thả lỏng toàn thân, hít thở sâu giúp cơ thể hồi phục nhẹ nhàng.`,
      isRepeatApp
        ? `- Duy trì tự tập luyện hằng ngày và vận dụng vào sinh hoạt tập thể.`
        : `- Tự chọn cách rèn luyện thêm ngoài giờ (cùng bạn/gia đình) để ${mp.realLifeTransfer}.`,
      `- Tự nhận xét (CHT – HT – HTT), khen bạn tiến bộ, thu dụng cụ gọn; rèn ${mp.qualitiesCue}.`
    ].join('\n');
  }
  return [
    isRepeatApp
      ? `- Duy trì tự tập luyện hằng ngày và vận dụng vào sinh hoạt tập thể.`
      : `- Tự chọn cách rèn luyện thêm ngoài giờ (cùng bạn/gia đình) để ${mp.realLifeTransfer}.`,
    `- Tự nhận xét tiến bộ, khen bạn, thu dụng cụ gọn; rèn ${mp.qualitiesCue}.`
  ].join('\n');
}

/**
 * Official 6C Strategy in Primary Physical Education (GDTC Tiểu học · GDPT 2018):
 * Confidence, Contribution, Celebration, Choice, Clear/Concise, Connection.
 */
export interface LessonStrategy6C {
  /** Short lesson-tailored overview of 6C focus for this exact period */
  summary: string;
  /** Confidence (Tự tin) */
  confidence: string;
  /** Contribution (Đóng góp) */
  contribution: string;
  /** Celebration (Khen ngợi / Công nhận) */
  celebration: string;
  /** Choice (Lựa chọn) */
  choice: string;
  /** Clear / Concise (Rõ ràng / Súc tích) */
  clearConcise: string;
  /** Connection (Gắn kết) */
  connection: string;
}

export interface BuildLessonStrategy6CParams {
  grade: number;
  week?: number;
  lessonNum?: number;
  title: string;
  topic?: string;
  warmupGame?: string;
  practiceGame?: string;
  rows?: Array<{ content?: string }>;
}

function cleanFocusTitleFor6C(title: string = '', topic: string = ''): string {
  const cleaned = (title || '')
    .replace(/^bài\s*\d+\s*[:.\-–]?\s*/i, '')
    .replace(/\(\s*tiết\s*\d+(?:\s*\/\s*\d+)?\s*\)/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (cleaned) return cleaned;
  return (topic || 'nội dung vận động trọng tâm').replace(/^chủ đề\s*\d+\s*[:.\-–]?\s*/i, '').trim();
}

/**
 * Builds a tailored, non-repetitive 6C Strategy profile specific to each of the 350 lessons
 * across all 35 weeks of Grades 1–5 (GDTC Tiểu học · GDPT 2018).
 */
export function buildLessonStrategy6C(params: BuildLessonStrategy6CParams): LessonStrategy6C {
  const grade = Math.max(1, Math.min(5, Number(params.grade) || 1));
  const gradeBand: GradeBand = grade === 1 ? 'k1' : grade <= 3 ? 'k23' : 'k45';
  const focusTitle = cleanFocusTitleFor6C(params.title, params.topic);
  const rowCorpus = (params.rows || []).map((r) => r.content || '').join('\n');
  const fullCorpus = `${params.topic || ''}\n${params.title || ''}\n${params.warmupGame || ''}\n${params.practiceGame || ''}\n${rowCorpus}`;

  const mp = detectMovementCompetencyProfile(fullCorpus, params.topic);
  const gp = detectGameCompetencyProfile(`${params.practiceGame || ''} ${params.warmupGame || ''} ${rowCorpus}`);
  const isAssessment = /kiểm tra|đánh giá|tổng kết|sơ kết|xếp loại|tiêu chuẩn rèn luyện/i.test(
    `${params.title || ''} ${rowCorpus.slice(0, 260)}`
  );
  const isSynthesis = !isAssessment && /ôn tổng hợp|tổng hợp\s*&|tiết cuối|hoàn thiện toàn bài/i.test(fullCorpus);
  const isReview = !isAssessment && !isSynthesis && /ôn tập|củng cố|tiết\s*[2-9]/i.test(`${params.title || ''} ${rowCorpus.slice(0, 300)}`);

  const suggested6CGames = suggestVnies6CGamesForLesson({
    grade,
    topic: params.topic,
    title: params.title,
    week: params.week,
    lessonNum: params.lessonNum
  });
  const vnGameSuggestion = `Gợi ý 6C (VNIES–Nike): KĐ "${suggested6CGames.openingGame.name}" (tr.${suggested6CGames.openingGame.pageRef}), Bổ trợ "${suggested6CGames.practiceGame.name}" (tr.${suggested6CGames.practiceGame.pageRef}), Hồi tĩnh "${suggested6CGames.cooldownGame.name}" (tr.${suggested6CGames.cooldownGame.pageRef}).`;

  const gameLabel = (params.practiceGame || params.warmupGame || '').trim();
  const gameRef = gameLabel ? ` và "${gameLabel}"` : ` và "${suggested6CGames.practiceGame.name}"`;

  if (isAssessment) {
    return {
      summary: `Chiến lược 6C chuẩn VNIES–Nike (<20% hướng dẫn · >80% vận động) giúp HS Lớp ${grade} bình tĩnh, tự tin hoàn thành kiểm tra "${focusTitle}".`,
      confidence: `Tạo tâm thế "em có thể" khi kiểm tra "${focusTitle}"; hỗ trợ lượt thử lại cho HS còn chậm để cảm nhận thành công.`,
      contribution: `Không để ai ngoài cuộc: phân công xếp khu vực, giữ trật tự và nhận xét xây dựng cho bạn.`,
      celebration: `Khen có chủ đích (đập tay, gọi tên tiến bộ so với chính mình) ở cả 3 mức CHT – HT – HTT (TT27).`,
      choice: `Cho chọn lượt ôn nhẹ, nhịp thử sức hoặc lượt kiểm tra bổ sung phù hợp thể trạng.`,
      clearConcise: `Nêu gọn tiêu chí (${mp.bodyControlCue}) bằng ngôn ngữ gần gũi (<20% thời lượng nói).`,
      connection: `Mở đầu "hô – ứng" thân thiện; gắn "${focusTitle}" với thói quen sức khỏe. Hồi tĩnh 6C: "${suggested6CGames.cooldownGame.name}" (tr.${suggested6CGames.cooldownGame.pageRef}).`
    };
  }

  const gradeConfidenceVerb =
    gradeBand === 'k1'
      ? `Chuyển "em không thể" thành "em có thể": mạnh dạn thử làm chậm "${focusTitle}" không sợ sai, thoải mái hòa nhập${gameRef}.`
      : `Tâm thế "em có thể" qua câu hỏi "Em đã làm bằng cách nào?": tự tin thử "${focusTitle}", sửa lỗi (${mp.typicalErrorCue}) và điều hành nhóm.`;

  const gradeContributionVerb =
    gradeBand === 'k1'
      ? `Không để ai ngoài cuộc: xếp xen kẽ hỗ trợ tập "${focusTitle}", giao việc nhẹ (xếp dụng cụ, nhắc khoảng cách).`
      : `Không để ai ngoài cuộc: xếp xen kẽ hỗ trợ, giao việc chung (tổ trưởng, trọng tài, xếp dụng cụ) và góp ý sửa lỗi (${mp.typicalErrorCue}).`;

  const phaseChoiceVerb = isSynthesis
    ? `Chọn chiến thuật tổ, tốc độ ghép nối, mức độ (CHT / HT / HTT) và thời gian – địa điểm tập ngoài giờ.`
    : isReview
    ? `Tự bầu đội trưởng, chọn nhịp ôn/mức thử thách (CHT / HT / HTT) và cách tập ngoài giờ cùng bạn hoặc gia đình.`
    : `Chọn mức thử thách vừa sức (CHT / HT / HTT) khi tập "${focusTitle}" và tự chọn cách tập ngoài giờ ở HĐ4.`;

  const clearConciseVerb = `Nguyên tắc vàng <20% hướng dẫn / >80% vận động (tr.17): tự xem tranh thử làm trước rồi khái quát gọn (${mp.bodyControlCue}); luật chơi gắn chơi thử ngay.`;

  const celebrationVerb = `Khen có chủ đích (đập tay "Tốt lắm / Rất giỏi") tiến bộ so với chính mình ở "${focusTitle}"${gameRef}; phân tích ngắn đội thắng, động viên đội chưa thắng.`;

  const connectionVerb = `Mở đầu "hô – ứng", hỏi thăm sức khỏe; GV cùng chơi/dẫn cổ vũ theo nhịp, liên hệ ${mp.realLifeTransfer}. ${vnGameSuggestion}`;

  return {
    summary: `Chiến lược 6C chuẩn VNIES–Nike (<20% hướng dẫn · >80% vận động) cho Lớp ${grade} ở nội dung "${focusTitle}".`,
    confidence: gradeConfidenceVerb,
    contribution: gradeContributionVerb,
    celebration: celebrationVerb,
    choice: phaseChoiceVerb,
    clearConcise: clearConciseVerb,
    connection: connectionVerb
  };
}

