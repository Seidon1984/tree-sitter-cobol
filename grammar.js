function sepBy(pattern, separator) {
  return seq(pattern, repeat(seq(separator, pattern)))
}

function nonempty(pattern1, pattern2) {
  return choice(
    seq(pattern1, optional(pattern2)),
    pattern2
  )
}

module.exports = grammar({
  name: 'cobol',
  word: $ => $._WORD,
  externals: $ => [
    $._WHITE_SPACES,
    $._LINE_PREFIX_COMMENT,
    $._LINE_SUFFIX_COMMENT,
    $._LINE_COMMENT,
    $.comment_entry,
    $._multiline_string,
    $.exec_body,
  ],

  extras: $ => [
    $._WHITE_SPACES,
    $._LINE_PREFIX_COMMENT,
    $._LINE_SUFFIX_COMMENT,
    $._LINE_COMMENT,
    $._LINE_COMMENT_ALIAS,
    $.copy_statement,
    $.comment,
  ],

  rules: {
    start: $ => repeat(
      choice(
        $.program_definition,
        //optional($.function_definition) //todo
      )
    ),

    _LINE_COMMENT_ALIAS: $ => alias($._LINE_COMMENT, $.comment),

    comment: $ => /\*>[^\n]*/,

    exec_statement: $ => seq(
      $.exec_start,
      optional($.exec_body),
      $.exec_end
    ),

    exec_start: $ => /[eE][xX][eE][cC][ \t]+([sS][qQ][lL][iI][mM][sS]|[sS][qQ][lL]|[cC][iI][cC][sS])/,
    exec_end: $ => /[eE][nN][dD]-[eE][xX][eE][cC]/,

    program_definition: $ => prec.right(seq(
      $.identification_division,
      optional($.environment_division),
      optional($.data_division),
      optional($.procedure_division), //todo
      repeat($.end_program), //todo
      //optional($.LINE_PREFIX_COMMENT),
    )),

    identification_division: $ => seq(
      $.kw_IDENTIFICATION, $.kw_DIVISION, '.',
      optional(
        seq($.kw_PROGRAM_ID, '.',
          $.program_name,
          optional(choice(
            $.as_literal,
            $.is_initial,
            $.is_common)),
          '.')),
      repeat(choice(
        $.author_section,
        $.installation_section,
        $.date_written_section,
        $.date_compiled_section,
        $.security_section)),
    ),

    program_name: $ => choice(
      $._WORD,
      $._LITERAL
    ),

    as_literal: $ => seq(
      $.kw_AS,
      $._LITERAL
    ),

    is_initial: $ => seq(
      $.kw_IS,
      $.kw_INITIAL
    ),

    is_common: $ => seq(
      $.kw_IS,
      $.kw_COMMON
    ),

    author_section: $ => seq(
      $.kw_AUTHOR, '.',
      field('comment', repeat1($.comment_entry)),
    ),

    installation_section: $ => seq(
      $.kw_INSTALLATION, '.',
      field('comment', repeat1($.comment_entry)),
    ),

    date_written_section: $ => seq(
      $.kw_DATE_WRITTEN, '.',
      field('comment', repeat1($.comment_entry)),
    ),

    date_compiled_section: $ => seq(
      $.kw_DATE_COMPILED, '.',
      field('comment', repeat1($.comment_entry)),
    ),

    security_section: $ => seq(
      $.kw_SECURITY, '.',
      field('comment', repeat1($.comment_entry)),
    ),

    function_definition: $ => seq(
      $.function_division,
      $.environment_division,
      $.data_division,
      $.procedure_division,
      $.end_function
    ),

    function_division: $ => seq(
      $.kw_FUNCTION_ID,
      '.',
      $.program_name,
      $.as_literal,
      '.'
    ),

    end_function: $ => seq(
      $.kw_END_FUNCTION,
      $.program_name,
      '.'
    ),

    environment_division: $ => seq(
      $.kw_ENVIRONMENT,
      $.kw_DIVISION,
      '.',
      optional($.configuration_section),
      optional($.input_output_section),
    ),

    configuration_section: $ => seq(
      $.kw_CONFIGURATION,
      $.kw_SECTION,
      '.',
      repeat($._configuration_paragraph)
    ),

    _configuration_paragraph: $ => choice(
      $.source_computer_paragraph,
      $.object_computer_paragraph,
      $.special_names_paragraph,
      $.repository_paragraph,
    ),

    source_computer_paragraph: $ => seq(
      $.kw_SOURCE_COMPUTER,
      '.',
      optional($._source_computer_entry),
    ),

    _source_computer_entry: $ => choice(
      seq($.WORD, '.'),
      seq($.WORD, $.with_debugging_mode, '.'),
      seq($.with_debugging_mode, '.')
    ),

    with_debugging_mode: $ => seq(
      optional($.kw_WITH),
      $.kw_DEBUGGING,
      $.kw_MODE
    ),

    object_computer_paragraph: $ => seq(
      $.kw_OBJECT_COMPUTER,
      '.',
      optional($._object_computer_entry)
    ),

    _object_computer_entry: $ => choice(
      seq($.WORD, '.'),
      seq($.WORD, repeat1($._object_clause), '.'),
      seq(repeat1($._object_clause), '.')
    ),

    _object_clause: $ => choice(
      $.object_computer_memory,
      $.object_computer_sequence,
      $.object_computer_segment
    ),

    object_computer_memory: $ => seq(
      $.kw_MEMORY,
      $.kw_SIZE,
      optional($.kw_IS),
      $.integer,
      choice(
        $.CHARACTERS,
        $.WORDS
      )
    ),

    object_computer_sequence: $ => seq(
      optional($.kw_PROGRAM),
      $._coll_sequence,
      optional($.kw_IS),
      $.qualified_word
    ),

    _coll_sequence: $ => seq(
      optional($.kw_COLLATING),
      $.kw_SEQUENCE
    ),

    object_computer_segment: $ => seq(
      $.kw_SEGMENT_LIMIT,
      optional($.kw_IS),
      $.integer
    ),

    special_names_paragraph: $ => seq(
      $.kw_SPECIAL_NAMES,
      '.',
      repeat(seq($.special_name, optional('.'))),
    ),

    special_name: $ => choice(
      $.mnemonic_name_clause,
      $.alphabet_name_clause,
      $.symbolic_characters_clause,
      $.locale_clause,
      $.class_name_clause,
      $.currency_sign_clause,
      $.decimal_point_clause,
      $.cursor_clause,
      $.crt_status_clause,
      $.screen_control,
      $.event_status,
    ),

    mnemonic_name_clause: $ => choice(
      seq(
        field('crt', $.WORD),
        optional($.kw_IS),
        $.kw_CRT
      ),
      seq(
        field('word', $.WORD),
        optional($.kw_IS),
        field('value', $.WORD),
        repeat($.special_name_mnemonic_on_off),
      ),
      seq(
        field('word', $.WORD),
        optional($.kw_IS),
        repeat1($.special_name_mnemonic_on_off),
      ),
      seq(
        $.kw_ARGUMENT_NUMBER,
        optional($.kw_IS),
        field('argument_number', $.WORD),
      ),
      seq(
        $.kw_ARGUMENT_VALUE,
        optional($.kw_IS),
        field('argument_value', $.WORD),
      ),
      seq(
        $.kw_ENVIRONMENT_NAME,
        optional($.kw_IS),
        field('environment_name', $.WORD),
      ),
      seq(
        $.kw_ENVIRONMENT_VALUE,
        optional($.kw_IS),
        field('environment_value', $.WORD),
      ),
    ),

    special_name_mnemonic_on_off: $ => seq(
      choice($.ON, $.OFF),
      optional($.kw_STATUS),
      optional($.kw_IS),
      $.WORD
    ),

    alphabet_name_clause: $ => seq(
      $.kw_ALPHABET,
      field('word', $.WORD),
      optional($.kw_IS),
      field('value', $._alphabet_definition),
    ),

    _alphabet_definition: $ => choice(
      $.NATIVE,
      $.STANDARD_1,
      $.STANDARD_2,
      $.EBCDIC,
      repeat1($.alphabet_literal),
    ),

    alphabet_literal: $ => choice(
      sepBy($._alphabet_lits, $.ALSO),
      seq($._alphabet_lits, $.THRU, $._alphabet_lits),
    ),

    _alphabet_lits: $ => choice(
      $.LITERAL,
      $.SPACE,
      $.ZERO,
      $.QUOTE,
      $.HIGH_VALUE,
      $.LOW_VALUE
    ),

    symbolic_characters_clause: $ => seq(
      $.kw_SYMBOLIC,
      optional($.kw_CHARACTERS),
      field('char_list', repeat1($.WORD)),
      optional(choice($.kw_IS, $.kw_ARE)),
      field('integer_list', repeat1($.integer)),
    ),

    locale_clause: $ => seq(
      $.kw_LOCALE,
      $.WORD,
      optional($.kw_IS),
      $.qualified_word,
    ),

    class_name_clause: $ => seq(
      $.kw_CLASS,
      field('x', $.WORD),
      optional($.kw_IS),
      field('list', repeat1($.class_item))
    ),

    class_item: $ => seq(
      $._basic_value,
      optional(seq($._THRU, $._basic_value))
    ),

    currency_sign_clause: $ => seq(
      $.kw_CURRENCY,
      optional($.kw_SIGN),
      optional($.kw_IS),
      $._LITERAL
    ),

    decimal_point_clause: $ => seq(
      $.kw_DECIMAL_POINT,
      optional($.kw_IS),
      $.kw_COMMA,
    ),

    cursor_clause: $ => seq(
      $.kw_CURSOR,
      optional($.kw_IS),
      $.qualified_word
    ),

    crt_status_clause: $ => seq(
      $.kw_CRT,
      $.kw_STATUS,
      optional($.kw_IS),
      $.qualified_word
    ),

    screen_control: $ => seq(
      $.kw_SCREEN,
      $.kw_CONTROL,
      optional($.kw_IS),
      $.qualified_word
    ),

    event_status: $ => seq(
      $.kw_EVENT_STATUS,
      optional($.kw_IS),
      $.qualified_word
    ),

    repository_paragraph: $ => seq(
      $.kw_REPOSITORY,
      '.',
      optional($._repository)
    ),

    _repository: $ => seq(
      repeat1($.repository_name),
      '.'
    ),

    repository_name: $ => seq(
      $.kw_FUNCTION,
      choice(
        repeat1($.LITERAL),
        $.ALL
      ),
      $.kw_INTRINSIC
    ),

    input_output_section: $ => choice(
      seq(
        $.kw_INPUT_OUTPUT, $.kw_SECTION, '.',
        optional($._file_control_paragraph),
        optional($._i_o_control_paragraph)
      ),
      $._file_control_paragraph,
      $._i_o_control_paragraph,
    ),

    _file_control_paragraph: $ => seq(
      $.kw_FILE_CONTROL, '.',
      repeat($.select_statement)
    ),

    select_statement: $ => seq(
      $.kw_SELECT,
      field('optional', optional($.OPTIONAL)),
      field('file_name', $.WORD),
      repeat($._select_clause),
      '.'
    ),

    _i_o_control_paragraph: $ => seq(
      $.kw_I_O_CONTROL, '.', optional($.i_o_control),
    ),

    i_o_control: $ => choice(
      seq(repeat1($.i_o_control_clause), optional('.')),
      seq(repeat1($.apply_clause), optional('.')),
    ),

    i_o_control_clause: $ => choice(
      $.same_clause,
      $.multiple_file_tape_clause,
      $.i_o_control_header,
    ),

    // todo this i_o_control does not exits
    i_o_control_header: $ => seq(
      $.WORD, '.'
    ),

    same_clause: $ => prec.right(seq(
      $.kw_SAME,
      field('option', choice(
        $.RECORD,
        $.SORT,
        $.SORT_MERGE
      )),
      optional($.kw_AREA),
      optional($.kw_FOR),
      field('file_name_list', repeat1($.WORD))
    )),

    multiple_file_tape_clause: $ => prec.right(seq(
      $.kw_MULTIPLE,
      optional($.kw_FILE),
      optional($.kw_TAPE),
      optional($.kw_CONTAINS),
      repeat1($.multiple_file)
    )),

    multiple_file: $ => seq(
      field('file_name', $.WORD),
      optional(seq($.POSITION, $.integer))
    ),

    apply_clause: $ => seq(
      $.kw_APPLY,
      choice(
        seq(
          $.kw_COMMITMENT_CONTROL,
          optional($.kw_ON),
          field('commitment_control', repeat1($.qualified_word)),
        ),
        seq(
          $.kw_CYL_OVERFLOW,
          optional($.kw_OF),
          field('cyl_overflow', $._LITERAL),
          $.kw_TRACKS,
          $.kw_ON,
          field('tracks_on', repeat1($.qualified_word)),
        ),
        seq(
          $.kw_CORE_INDEX,
          $.kw_TO,
          field('core_index_to', $.qualified_word),
          $.kw_ON,
          field('core_index_on', repeat1($.qualified_word))
        ),
        seq(
          $.kw_FORMS_OVERLAY,
          $.kw_TO,
          field('forms_overlay_to', $.qualified_word),
          $.kw_ON,
          field('forms_overlay_on', repeat1($.qualified_word))
        ),
        seq(
          $.kw_CLOSE_NOFEED,
          $.kw_ON,
          field('close_nofeed_on', repeat1($.qualified_word)),
        ),
      )
    ),

    _select_clause: $ => choice(
      $.assign_clause,
      $.access_mode_clause,
      $.alternative_record_key,
      $.collating_sequence_clause,
      $.file_status_clause,
      $.lock_mode_clause,
      $.organization_clause,
      $.padding_character_clause,
      $.record_delimiter_clause,
      $.record_key_clause,
      $.relative_key_clause,
      $.reserve_clause,
      $.sharing_clause,
      $.error,
      $.nominal_key_clause,
    ),

    assign_clause: $ => seq(
      $.kw_ASSIGN,
      optional($.kw_TO),
      field('external_or_dynamic', optional($._ext_clause)),
      field('to', choice(
        $.DISK,
        $.PRINTER,
        seq(optional($._device), $._assignment_name),
      ))
    ),

    _ext_clause: $ => choice(
      $.EXTERNAL,
      $.DYNAMIC
    ),

    _device: $ => choice(
      $.DISK,
      $.PRINTER,
    ),

    _assignment_name: $ => choice(
      $._LITERAL,
      $.DISPLAY,
      seq(
        optional($._LITERAL), repeat1($.qualified_word)
      )
    ),

    access_mode_clause: $ => seq(
      $.kw_ACCESS,
      optional($.kw_MODE),
      optional($.kw_IS),
      choice(
        $.SEQUENTIAL,
        $.DYNAMIC,
        $.RANDOM
      )
    ),

    alternative_record_key: $ => seq(
      $.kw_ALTERNATE,
      $.kw_RECORD,
      optional($.kw_KEY),
      optional($.kw_IS),
      field('reference', $.qualified_word),
      field('with_dups', optional($.with_dups)),
    ),

    with_dups: $ => seq(
      optional($.kw_WITH),
      $.kw_DUPLICATES
    ),

    collating_sequence_clause: $ => seq(
      $._coll_sequence,
      optional($.kw_IS),
      $.WORD
    ),

    _coll_sequence: $ => seq(
      optional($.kw_COLLATING),
      $.kw_SEQUENCE
    ),

    file_status_clause: $ => seq(
      field('file_or_sort', optional($._file_or_sort)),
      $.kw_STATUS,
      optional($.kw_IS),
      field('reference', $.qualified_word),
      field('reference2', optional($.qualified_word)),
    ),

    _file_or_sort: $ => choice(
      $.FILE,
      $.SORT
    ),

    lock_mode_clause: $ => seq(
      $.kw_LOCK,
      optional($.kw_MODE),
      optional($.kw_IS),
      $.lock_mode
    ),

    lock_mode: $ => choice(
      seq(
        choice($.MANUAL, $.AUTOMATIC),
        field('lock_with', optional($._lock_with))
      ),
      $.EXCLUSIVE
    ),

    _lock_with: $ => (
      seq(
        $.kw_WITH, $.kw_LOCK, $.kw_ON,
        optional($.MULTIPLE),
        choice($.kw_RECORD, $.kw_RECORDS)
      ),
      seq($.kw_WITH, $.RECORD)
    ),

    organization_clause: $ => seq(
      optional(seq($.kw_ORGANIZATION, optional($.kw_IS))),
      choice(
        $.INDEXED,
        seq($.RECORD, optional($.kw_BINARY), $.SEQUENTIAL),
        $.SEQUENTIAL,
        $.RELATIVE,
      )
    ),

    padding_character_clause: $ => seq(
      $.kw_PADDING,
      optional($.kw_CHARACTER),
      optional($.kw_IS),
      choice($.qualified_word, $._LITERAL)
    ),

    record_delimiter_clause: $ => seq(
      $.kw_RECORD,
      $.kw_DELIMITER,
      optional($.kw_IS),
      $.kw_STANDARD_1
    ),

    record_key_clause: $ => seq(
      $.kw_RECORD,
      optional($.kw_KEY),
      optional($.kw_IS),
      field('reference', $.qualified_word),
      optional(seq(
        field('key_is_eq', optional(choice(
          seq($.SOURCE, $.kw_IS),
          '='
        ))
        ),
        field('split_key_list', repeat1($.qualified_word))
      ))
    ),

    relative_key_clause: $ => seq(
      $.kw_RELATIVE,
      optional($.kw_KEY),
      optional($.kw_IS),
      $.qualified_word
    ),

    reserve_clause: $ => seq(
      $.kw_RESERVE,
      choice(
        seq($.integer, optional(choice($.kw_AREA, $.kw_AREAS))),
        $.NO
      )
    ),

    sharing_clause: $ => seq(
      $.kw_SHARING,
      optional($.kw_WITH),
      choice(
        seq($.ALL, optional($.kw_OTHER)),
        seq($.NO, optional($.kw_OTHER)),
        seq($.READ, $.ONLY),
      )
    ),

    error: $ => /todo_error/,

    nominal_key_clause: $ => seq(
      $.kw_NOMINAL,
      optional($.kw_KEY),
      optional($.kw_IS),
      $.qualified_word
    ),

    data_division: $ => seq(
      $.kw_DATA, $.kw_DIVISION, '.',
      optional($.file_section),
      optional($.working_storage_section),
      optional($.local_storage_section),
      optional($.linkage_section),
      optional($.report_section),
      optional($.screen_section),
    ),

    file_section: $ => choice(
      seq(
        $.kw_FILE,
        $.kw_SECTION,
        '.',
        repeat($.file_description)
      ),
      seq(
        $.file_type,
        seq(
          $.file_description_entry,
          optional($.record_description_list),
          repeat1($.file_description)
        )
      )
    ),

    file_description: $ => seq(
      $.file_type,
      $.file_description_entry,
      $.record_description_list
    ),

    file_type: $ => choice(
      $.FD,
      $.SD
    ),

    file_description_entry: $ => seq(
      $.WORD,
      repeat($.file_description_clause),
      '.'
    ),

    file_description_clause: $ => choice(
      seq(optional($.kw_IS), $.EXTERNAL),
      seq(optional($.kw_IS), $.GLOBAL),
      $.block_contains_clause,
      $.record_clause,
      $.label_records_clause,
      $.value_of_clause,
      $.data_records_clause,
      $.linage_clause,
      $.recording_mode_clause,
      $.code_set_clause,
      $.report_clase,
      $.error,
    ),

    block_contains_clause: $ => prec.left(seq(
      $.kw_BLOCK,
      optional($.kw_CONTAINS),
      field('num', $.integer),
      field('to', optional(seq($.kw_TO, $.integer))),
      optional(choice($.kw_CHARACTERS, $.kw_RECORDS))
    )),

    record_clause: $ => choice(
      seq(
        $.kw_RECORD,
        optional($.kw_CONTAINS),
        field('num', $.integer),
        field('to', optional(seq($.kw_TO, $.integer))),
        optional($.kw_CHARACTERS)
      ),
      seq(
        $.kw_RECORD,
        optional($.kw_IS),
        $.VARYING,
        optional($.kw_IN),
        optional($.kw_SIZE),
        field('from', optional(seq(optional($.kw_FROM), $.integer))),
        field('to', optional(seq($.kw_TO, $.integer))),
        optional($.kw_CHARACTERS),
        field('depend', optional(seq($.kw_DEPENDING, optional($.kw_ON), $.qualified_word))),
      )
    ),

    label_records_clause: $ => seq(
      $.kw_LABEL,
      $._records,
      choice($.STANDARD, $.OMITTED)
    ),

    _records: $ => prec.left(choice(
      seq($.kw_RECORD, optional($.kw_IS)),
      seq($.kw_RECORDS, optional($.kw_ARE)),
    )),

    value_of_clause: $ => seq(
      $.kw_VALUE, $.kw_OF,
      field('name', choice($.WORD, $.FILE_ID)),
      optional($.kw_IS),
      field('value', choice($._LITERAL, $.qualified_word))
    ),

    data_records_clause: $ => seq(
      $.kw_DATA,
      $._records,
      repeat1($.qualified_word),
    ),

    linage_clause: $ => seq(
      $.kw_LINAGE,
      optional($.kw_IS),
      field('reference', choice($.qualified_word, $._LITERAL)),
      optional($.kw_LINES),
      field('lines', repeat($.linage_lines)),
    ),

    linage_lines: $ => choice(
      $.linage_footing,
      $.linage_top,
      $.linage_bottom
    ),

    linage_footing: $ => seq(
      optional($.kw_WITH),
      $.kw_FOOTING,
      optional($.kw_AT),
      field('reference', choice($.qualified_word, $._LITERAL)),
      optional($.kw_LINES)
    ),

    linage_top: $ => seq(
      optional($.kw_AT),
      $.kw_TOP,
      field('reference', choice($.qualified_word, $._LITERAL)),
      optional($.kw_LINES)
    ),

    linage_bottom: $ => seq(
      optional($.kw_AT),
      $.kw_BOTTOM,
      field('reference', choice($.qualified_word, $._LITERAL)),
    ),

    recording_mode_clause: $ => seq(
      $.kw_RECORDING,
      optional($.kw_MODE),
      optional($.kw_IS),
      field('mode', $.WORD)
    ),

    code_set_clause: $ => seq(
      $.kw_CODE_SET,
      optional($.kw_IS),
      field('code_set', $.WORD)
    ),

    report_clase: $ => choice(
      seq($.kw_REPORT, optional($.kw_IS), field('name', $.WORD)),
      seq($.kw_REPORTS, optional($.kw_ARE), field('name', $.WORD)),
    ),

    record_description_list: $ => seq(
      repeat1(seq($.data_description, repeat1('.')))
    ),

    working_storage_section: $ => seq(
      $.kw_WORKING_STORAGE, $.kw_SECTION, '.',
      repeat(seq(choice($.data_description, $.exec_statement), repeat1('.')))
    ),

    data_description: $ => choice(
      $.constant_entry,
      seq(
        $.level_number, $.entry_name,
        repeat($._data_description_clause), optional($._LITERAL)
      ),
      seq(
        $.level_number,
        repeat1($._data_description_clause), optional($._LITERAL)
      ),
      /*seq(
        $.level_number_88, $.entry_name
      ),*/
    ),

    level_number: $ => /[0-9][0-9]?/,
    level_number_88: $ => /88/,

    entry_name: $ => choice(
      $.kw_FILLER,
      $._WORD
    ),

    constant_entry: $ => seq(
      $.level_number,
      field('name', $.WORD),
      $.kw_CONSTANT,
      field('is_global', seq(optional($.kw_IS), $.GLOBAL)),
      optional($.kw_AS),
      $._lit_or_length,
    ),

    _lit_or_length: $ => choice(
      $._literal,
      field('length_of', seq($.kw_LEADING, optional($.kw_OF), $._identifier)),
      field('byte_length_of', seq($.kw_BYTE_LENGTH, optional($.kw_OF), $._identifier)),
    ),

    _data_description_clause: $ => choice(
      $.redefines_clause,
      $.external_clause,
      $.global_clause,
      $.picture_clause,
      $.usage_clause,
      $.sign_clause,
      $.occurs_clause,
      $.justified_clause,
      $.synchronized_clause,
      $.blank_clause,
      $.based_clause,
      $.value_clause,
      $.renames_clause,
      $.any_length_clause,
      $.error
    ),

    redefines_clause: $ => seq(
      $.kw_REDEFINES, $._identifier
    ),

    _identifier: $ => prec.right(choice(
      $.qualified_word,
      seq($.qualified_word, $.subref),
      seq($.qualified_word, $.refmod),
      seq($.qualified_word, $.subref, $.refmod),
    )),

    qualified_word: $ => sepBy(
      $.WORD, $._in_of
    ),

    _in_of: $ => choice(
      $.kw_IN,
      $.kw_OF
    ),

    subref: $ => seq(
      '(',
      $._exp_list,
      ')'
    ),

    refmod: $ => seq(
      '(',
      $._exp,
      ':',
      optional($._exp),
      ')'
    ),

    _exp_list: $ => repeat1($._exp),

    _exp: $ => choice(
      $._arith_x,
      $._binary_exp,
      $._unary_exp,
      seq('(', $._exp, ')')
    ),

    _binary_exp: $ => choice(
      $.pow_exp,
      $.mul_exp,
      $.div_exp,
      $.add_exp,
      $.sub_exp,
    ),

    _unary_exp: $ => prec(4, choice(
      $.positive_exp,
      $.negative_exp
    )),

    positive_exp: $ => seq(
      '+',
      field('value', $._exp)
    ),

    negative_exp: $ => seq(
      '-',
      field('value', $._exp)
    ),

    add_exp: $ => prec.left(1, seq(
      field('left', $._exp),
      '+',
      field('right', $._exp)
    )),

    sub_exp: $ => prec.left(1, seq(
      field('left', $._exp),
      '-',
      field('right', $._exp)
    )),

    mul_exp: $ => prec.left(2, seq(
      field('left', $._exp),
      '*',
      field('right', $._exp)
    )),

    div_exp: $ => prec.left(2, seq(
      field('left', $._exp),
      '/',
      field('right', $._exp)
    )),

    pow_exp: $ => prec.left(3, seq(
      field('left', $._exp),
      '^',
      field('right', $._exp)
    )),

    //todo
    _arith_x: $ => choice(
      $._identifier,
      seq($.LENGTH, optional($.kw_OF), $._identifier),
      seq($.LENGTH, optional($.kw_OF), $._basic_literal),
      seq($.LENGTH, optional($.kw_OF), $.function_),
      $._basic_literal,
      $.function_,
      $.linage_counter,
    ),

    external_clause: $ => seq(
      optional($.kw_IS),
      $.EXTERNAL,
      optional(seq(
        $.kw_AS,
        $._LITERAL,
      ))
    ),

    global_clause: $ => seq(
      optional($.kw_IS),
      $.GLOBAL
    ),

    picture_clause: $ => seq(
      choice($.kw_PICTURE, $.kw_PIC),
      optional($.kw_IS),
      $._picture_string
    ),

    //todo
    _picture_string: $ => choice(
      $.picture_x,
      $.picture_n,
      $.picture_9,
      $.picture_a,
      $.picture_edit,
    ),

    picture_x: $ => /([xX](\([0-9]+\))?)+/,

    picture_n: $ => /([nN](\([0-9]+\))?)+/,

    picture_9: $ => choice(
      $._picture_9_z,
      $._picture_9_v_1,
      $._picture_9_v_2,
    ),
    _picture_9_z: $ => /[sS]?(9(\([0-9]+\))?)+([zZ](\([0-9]+\))?)+/,
    _picture_9_v_1: $ => /[sS]?([pP9](\([0-9]+\))?)+([vV]([pP9](\([0-9]+\))?)*)?/,
    _picture_9_v_2: $ => /[sS]?[vV]([pP9](\([0-9]+\))?)*/,

    picture_a: $ => /([aA](\([0-9]+\))?)+/,

    picture_edit: $ => /([aAxX9bBvVzZpPwW\(\)0-9$/,\.*+<>-]|[cC][rR]|[dD][bB])*([aAxX9bBvVzZpPwW\(\)0-9$/,*+<>-]|[cC][rR]|[dD][bB])/,

    usage_clause: $ => seq(
      optional(seq($.kw_USAGE, optional($.kw_IS))),
      $._usage
    ),

    _usage: $ => choice(
      $.BINARY,
      $.COMPUTATIONAL,
      $.COMP,
      $.COMP_1,
      $.COMP_2,
      $.COMP_3,
      $.COMP_4,
      $.COMP_5,
      $.COMP_X,
      $.DISPLAY,
      $.INDEX,
      $.PACKED_DECIMAL,
      $.POINTER,
      $.PROGRAM_POINTER,
      $.SIGNED_SHORT,
      $.SIGNED_INT,
      $.SIGNED_LONG,
      $.UNSIGNED_SHORT,
      $.UNSIGNED_INT,
      $.UNSIGNED_LONG,
      seq($.BINARY_CHAR, $.SIGNED),
      seq($.BINARY_CHAR, $.UNSIGNED),
      $.BINARY_CHAR,
      seq($.BINARY_SHORT, $.SIGNED),
      seq($.BINARY_SHORT, $.UNSIGNED),
      $.BINARY_SHORT,
      seq($.BINARY_LONG, $.SIGNED),
      seq($.BINARY_LONG, $.UNSIGNED),
      $.BINARY_LONG,
      seq($.BINARY_DOUBLE, $.SIGNED),
      seq($.BINARY_DOUBLE, $.UNSIGNED),
      $.BINARY_DOUBLE,
      seq($.BINARY_C_LONG, $.SIGNED),
      seq($.BINARY_C_LONG, $.UNSIGNED),
      $.BINARY_C_LONG,
      $.NATIONAL
    ),

    sign_clause: $ => seq(
      optional($.kw_SIGN),
      optional($.kw_IS),
      choice($.LEADING, $.TRAILING),
      optional(seq($.SEPARATE, optional($.kw_CHARACTER)))
    ),

    occurs_clause: $ => seq(
      $.kw_OCCURS,
      field('num', $.integer),
      field('to', optional(seq($.kw_TO, $.integer))),
      optional($.kw_TIMES),
      field('depending', optional(seq($.kw_DEPENDING, optional($.kw_ON), $.qualified_word))),
      field('key_spec', optional($.occurs_key_spec)),
    ),

    occurs_key_spec: $ => choice(
      seq(repeat1($.occurs_key), optional($.occurs_indexed)),
      seq($.occurs_indexed, repeat($.occurs_key))
    ),

    occurs_key: $ => seq(
      choice($.ASCENDING, $.DESCENDING),
      optional($.kw_KEY),
      optional($.kw_IS),
      field('keys', repeat1($.qualified_word))
    ),

    occurs_indexed: $ => seq(
      $.kw_INDEXED,
      optional($.kw_BY),
      repeat1($.WORD)
    ),

    justified_clause: $ => seq(
      choice($.kw_JUSTIFIED, $.kw_JUST),
      optional($.RIGHT)
    ),

    synchronized_clause: $ => seq(
      choice($.kw_SYNCHRONIZED, $.kw_SYNC),
      optional(choice($.LEFT, $.RIGHT))
    ),

    blank_clause: $ => seq(
      $.kw_BLANK,
      optional($.kw_WHEN),
      $._ZERO,
    ),

    based_clause: $ => $.kw_BASED,

    value_clause: $ => prec.right(seq(
      choice($.kw_VALUE, $.kw_VALUES),
      optional(choice($.kw_IS, $.kw_ARE)),
      repeat1($.value_item),
      optional($.kw_WHEN),
      optional($.kw_SET),
      optional($.kw_TO),
      optional(seq(
        $.kw_FALSE,
        optional($.kw_IS),
        field('when_set_to_false', $._literal)))
    )),

    value_item: $ => seq(
      $._literal,
      optional(seq(
        $.THRU,
        $._literal
      ))
    ),

    value_when_clause: $ => seq(
    ),

    renames_clause: $ => seq(
      $.kw_RENAMES,
      $.qualified_word,
      optional(seq($._THRU, $.qualified_word))
    ),

    any_length_clause: $ => seq(
      $.kw_ANY,
      $.kw_LENGTH
    ),

    local_storage_section: $ => seq(
      $.kw_LOCAL_STORAGE,
      $.kw_SECTION,
      '.',
      $.record_description_list
    ),

    linkage_section: $ => seq(
      $.kw_LINKAGE, $.kw_SECTION, '.',
      $.record_description_list
    ),

    report_section: $ => /report_section/,
    screen_section: $ => /screen_section/,

    //todo
    procedure_division: $ => seq(
      $.kw_PROCEDURE, $.kw_DIVISION,
      optional($.procedure_using_chaining),
      optional($.procedure_returning),
      '.',
      optional($.procedure_declaratives),
      optional($._procedure_division_contenet)
    ),

    procedure_using_chaining: $ => seq(
      choice($.USING, $.CHAINING),
      repeat($.procedure_param),
    ),

    procedure_param: $ => seq(
      optional($.procedure_type),
      optional($.size),
      optional($.OPTIONAL),
      $._WORD
    ),

    procedure_type: $ => seq(
      optional($.kw_BY),
      choice($.VALUE, $.REFERENCE)
    ),

    size: $ => choice(
      seq($.SIZE, optional($.kw_IS), $.AUTO),
      seq($.SIZE, optional($.kw_IS), $.DEFAULT),
      seq($.UNSIGNED, $.SIZE, optional($.kw_IS), $.integer),
      seq($.SIZE, optional($.kw_IS), $.integer),
    ),

    procedure_type: $ => seq(
      optional($.kw_BY),
      choice($.REFERENCE, $.VALUE)
    ),

    procedure_returning: $ => seq(
      $.kw_RETURNING,
      $._WORD
    ),

    procedure_declaratives: $ => seq(
      $.kw_DECLARATIVES, '.',
      optional($._procedure_division_declaratives_content),
      $.kw_END, $.kw_DECLARATIVES, '.'
    ),

    _procedure_division_headers: $ => repeat1(choice(
      $.section_header,
      $.paragraph_header,
    )),

    _procedure_division_statements_before_header: $ => prec(1, seq(
      repeat($._procedure_division_statement),
      $._end_statement
    )),

    _procedure_division_contenet: $ => prec.right(choice(
      seq(
        optional($._procedure_division_headers),
        repeat(seq(
          $._procedure_division_statements_before_header,
          $._procedure_division_headers,
        )),
        repeat1($._procedure_division_statement)
      ),
      seq(
        optional($._procedure_division_headers),
        repeat1(seq(
          $._procedure_division_statements_before_header,
          $._procedure_division_headers,
        )),
        repeat($._procedure_division_statement)
      ),
    )),

    _procedure_division_declaratives_content: $ => prec.right(1, choice(
      $._procedure_division_headers,
      seq(
        optional($._procedure_division_headers),
        repeat1(seq(
          $._procedure_division_statements_before_header,
          $._procedure_division_headers,
        )),
      ),
      seq(
        optional($._procedure_division_headers),
        repeat(seq(
          $._procedure_division_statements_before_header,
          $._procedure_division_headers,
        )),
        $._procedure_division_statements_before_header,
      ),
    )),

    _procedure_division_statement: $ => choice(
      $._statement,
      $._start_handler,
      $._end_statement,
    ),

    _procedure: $ => choice(
      $.section_header,
      $.paragraph_header,
      $._statement,
      $._start_handler,
      $._end_statement,
    ),

    section_header: $ => seq(
      field('name', choice($._WORD, $.integer)),
      $.kw_SECTION,
      optional($._LITERAL),
      '.'
    ),

    paragraph_header: $ => seq(
      field('name', choice($._WORD, $.integer)),
      '.'
    ),

    end_program: $ => prec(1, seq(
      $.kw_END_PROGRAM,
      $.program_name,
      '.'
    )),

    _statement: $ => choice(
      $.exec_statement,
      $.accept_statement,
      $.add_statement,
      $.allocate_statement,
      $.alter_statement,
      $.call_statement,
      $.cancel_statement,
      $.close_statement,
      $.continue_statement,
      $.compute_statement,
      $.delete_statement,
      $.display_statement,
      $.divide_statement,
      $.exit_statement,
      $.goback_statement,
      $.goto_statement,
      $.initialize_statement,
      $.inspect_statement,
      $.merge_statement,
      $.move_statement,
      $.multiply_statement,
      $.open_statement,
      $.perform_statement_call_proc,
      $.read_statement,
      $.release_statement,
      $.return_statement,
      $.rewrite_statement,
      $.search_statement,
      $.set_statement,
      $.sort_statement,
      $.start_statement,
      $.stop_statement,
      $.string_statement,
      $.subtract_statement,
      $.unstring_statement,
      $.use_statement,
      $.write_statement,
      $.next_sentence_statement,
    ),

    _end_statement: $ => choice(
      $.END_ACCEPT,
      $.END_ADD,
      $.END_CALL,
      $.END_COMPUTE,
      $.END_DELETE,
      $.END_DISPLAY,
      $.END_DIVIDE,
      $.END_MULTIPLY,
      $.END_READ,
      $.END_SEARCH,
      $.END_SUBTRACT,
      $.END_WRITE,
      $.END_PERFORM,
      $.END_IF,
      $.END_EVALUATE,
      $.END_RETURN,
      $.END_REWRITE,
      $.END_START,
      $.END_STRING,
      $.END_UNSTRING,
      $.period
    ),

    period: $ => '.',

    _start_handler: $ => choice(
      $.on_exception,
      $.not_on_exception,
      $.on_size_error,
      $.not_on_size_error,
      $.on_overflow,
      $.not_on_overflow,
      $.at_end,
      $.not_at_end,
      $.eop,
      $.not_eop,
      $.invalid_key,
      $.not_invalid_key,

      $.evaluate_header,
      $.when,
      $.when_other,
      $.perform_statement_loop,
      $.if_header,
      $.else_if_header,
      $.else_header,
    ),

    copy_statement: $ => seq(
      $.kw_COPY,
      field('book', optional(choice($.WORD, $.string))),
      field('lib_name', optional(seq(
        $._in_of,
        choice($.WORD, $.string)))
      ),
      field('supress', optional($.SUPPRESS)),
      optional($.replacing_clause),
      '.'
    ),

    replacing_clause: $ => seq(
      field('leading_or_trailing', optional(choice($.LEADING, $.TRAILING))),
      field('x', choice($.WORD, $.string)),
      optional($.kw_BY),
      field('by', choice($.WORD, $.string)),
    ),

    start_statement: $ => seq(
      $.kw_START,
      field('file_name', $.WORD),
      optional($.start_key),
    ),

    start_key: $ => seq(
      $.kw_KEY,
      field('op', choice(
        $.eq,
        $.gt,
        $.lt,
        $.ne,
        $.ge,
        $.ne
      )),
      field('keys', repeat1($._identifier))
    ),

    stop_statement: $ => choice(
      seq(
        $.kw_STOP,
        $.kw_RUN,
        optional(choice(
          field('returning', seq($.kw_RETURNING, $._x)),
          field('giving', seq($.kw_GIVING, $._x))
        ))
      ),
      seq(
        $.kw_STOP,
        field('x', $._simple_value),
      )
    ),

    accept_statement: $ => seq(
      $.kw_ACCEPT,
      $._accept_body,
    ),

    _accept_body: $ => prec.right(seq(
      $._identifier,
      choice(
        seq(
          optional($.at_line_column),
          optional($.with_accp_attr),
        ),
        seq(
          $.kw_FROM,
          field('from', choice(
            seq($.ESCAPE, $.KEY),
            $.LINES,
            $.COLUMNS,
            seq($.DATE, optional($.YYYYMMDD)),
            seq($.DAY, optional($.YYYYDDD)),
            $.DAY_OF_WEEK,
            $.TIME,
            $.COMMAND_LINE,
            $.ENVIRONMENT_VALUE,
            $.ENVIRONMENT,
            $.ARGUMENT_NUMBER,
            $.ARGUMENT_VALUE,
            $.MNEMONIC_NAME,
            $.WORD
          ))
        )
      )
    )),

    at_line_column: $ => choice(
      seq(optional($.kw_AT), $.line_number, $.column_number),
      seq(optional($.kw_AT), $.column_number, $.line_number),
      seq(optional($.kw_AT), $.column_number),
      seq(optional($.kw_AT), $.line_number),
      seq($.kw_AT, $._simple_value)
    ),

    line_number: $ => seq(
      $.kw_LINE,
      optional($.kw_NUMBER),
      $._id_or_lit,
    ),

    column_number: $ => seq(
      choice($.kw_POSITION, $.kw_COLUMN),
      optional($.kw_NUMBER),
      $._id_or_lit,
    ),

    with_accp_attr: $ => seq(
      $.kw_WITH, repeat1(choice(
        $.BELL,
        $.BLINK,
        $.HIGHLIGHT,
        $.LOWLIGHT,
        $.REVERSE_VIDEO,
        $.UNDERLINE,
        $.OVERLINE,
        seq(choice($.BACKGROUND_COLOR, $.FOREGROUND_COLOR), optional($.kw_IS), $._num_or_id_or_lit),
        seq($.SCROLL, choice($.UP, $.DOWN), optional(seq(
          optional($.BY),
          $._num_or_id_or_lit,
          choice($.LINE, $.LINES)))),
        $.AUTO,
        $.FULL,
        $.REQUIRED,
        $.UPDATE,
        $.PROMPT
      ))
    ),

    add_statement: $ => seq(
      $.kw_ADD,
      $._add_body,
    ),

    _add_body: $ => seq(
      choice(
        seq(
          field('from', repeat1($._x)),
          $.kw_TO,
          field('to', repeat1($.arithmetic_x)),
        ),
        seq(
          field('from', repeat1($._x)),
          field('to', optional(seq($.kw_TO, $._x))),
          $.kw_GIVING,
          field('giving', repeat1($.arithmetic_x)),
        ),
        seq(
          $.CORRESPONDING,
          field('from', $._identifier),
          $.kw_TO,
          field('to', seq($._identifier, optional($.ROUNDED))),
        )
      ),
    ),

    _size_error_block: $ => nonempty(
      $.on_size_error,
      $.not_on_size_error,
    ),

    on_size_error: $ => seq(
      $.kw_ON,
      $.kw_SIZE,
      $.kw_ERROR,
    ),

    not_on_size_error: $ => seq(
      $.kw_NOT,
      $.kw_ON,
      $.kw_SIZE,
      $.kw_ERROR,
    ),

    allocate_statement: $ => prec(1, seq(
      $.kw_ALLOCATE,
      choice(
        seq(
          field('x', $.WORD),
          field('initialized', optional($.INITIALIZED)),
          field('returning', optional(seq($.kw_RETURNING, $._target_x)))
        ),
        seq(
          field('x', $.expr),
          $.CHARACTERS,
          field('initialized', optional($.INITIALIZED)),
          field('returning', optional(seq($.kw_RETURNING, $._target_x)))
        )
      )
    )),

    alter_statement: $ => seq(
      $.kw_ALTER,
      repeat1($.alter_option)
    ),

    alter_option: $ => seq(
      field('proc_name', $._id_or_lit),
      $.TO,
      optional(seq(
        $.PROCEED,
        $.TO
      )),
      field('to', $._id_or_lit)
    ),

    call_statement: $ => seq(
      $._call_header
    ),

    _call_header: $ => seq(
      $.kw_CALL,
      field('x', $._id_or_lit_or_func),
      field('using', optional(seq(
        $.kw_USING,
        repeat1($._call_param)
      ))),
      optional(choice(
        field('returning', seq($.kw_RETURNING, $._identifier),
          field('giving', seq($.kw_GIVING, $._identifier)),
        )))
    ),

    _call_param: $ => choice(
      $.call_param_omitted,
      $.call_param_arg,
    ),

    call_param_omitted: $ => seq(
      optional($._call_type), $.kw_OMITTED
    ),

    call_param_arg: $ => seq(
      optional($._call_type),
      optional($._size_option),
      $._x
    ),

    _call_type: $ => choice(
      $.by_reference,
      $.by_content,
      $.by_value,
    ),

    by_reference: $ => seq(optional($.kw_BY), $.kw_REFERENCE),
    by_content: $ => seq(optional($.kw_BY), $.kw_CONTENT),
    by_value: $ => seq(optional($.kw_BY), $.kw_VALUE),

    _size_option: $ => choice(
      $.size_is_auto,
      $.size_is_default,
      $.unsigned_size_is,
      $.size_is,
    ),

    size_is_auto: $ => seq($.kw_SIZE, optional($.kw_IS), $.kw_AUTO),
    size_is_default: $ => seq($.kw_SIZE, optional($.kw_IS), $.kw_DEFAULT),
    unsigned_size_is: $ => seq($.kw_UNSIGNED, $.kw_SIZE, optional($.kw_IS), $.integer),
    size_is: $ => seq($.kw_SIZE, optional($.kw_IS), $.integer),

    on_exception: $ => seq(
      optional($.kw_ON),
      $.kw_EXCEPTION,
    ),

    on_overflow: $ => seq(
      optional($.kw_ON),
      $.kw_OVERFLOW,
    ),

    not_on_exception: $ => seq(
      $.kw_NOT,
      optional($.kw_ON),
      $.kw_EXCEPTION,
    ),

    not_on_overflow: $ => seq(
      $.kw_NOT,
      optional($.kw_ON),
      $.kw_OVERFLOW,
    ),

    cancel_statement: $ => seq(
      $.kw_CANCEL,
      field('all', optional($.ALL)),
      repeat($._id_or_lit)
    ),

    close_statement: $ => seq(
      $.kw_CLOSE,
      repeat1($.close_arg),
    ),

    compute_statement: $ => seq(
      $.kw_COMPUTE,
      field('left', repeat1($.arithmetic_x)),
      choice('=', $.kw_EQUAL),
      field('right', $.expr),
    ),

    close_arg: $ => seq(
      field('file_handler', $.WORD),
      optional($.close_option)
    ),

    close_option: $ => choice(
      seq(
        choice($.REEL, $.UNIT),
        optional($._close_removal)
      ),
      seq(optional($.kw_WITH), $.NO, $.REWIND),
      seq(optional($.kw_WITH), $.LOCK),
    ),

    _close_removal: $ => seq(
      optional($.kw_FOR),
      $.REMOVAL
    ),

    continue_statement: $ => $.kw_CONTINUE,

    delete_statement: $ => seq(
      $.kw_DELETE,
      field('file_name', $.WORD),
      optional(choice($.kw_RECORD, $.kw_RECORDS)),
    ),

    display_statement: $ => seq(
      $.kw_DISPLAY,
      $._display_body,
    ),

    _display_body: $ => prec.right(choice(
      seq($._id_or_lit, $.kw_UPON_ENVIRONMENT_NAME),
      seq($._id_or_lit, $.kw_UPON_ENVIRONMENT_VALUE),
      seq($._id_or_lit, $.kw_UPON_ARGUMENT_NUMBER),
      seq($._id_or_lit, $.kw_UPON_COMMAND_LINE),
      seq(repeat1($._x), optional($.at_line_column), optional($.with_clause)),
      seq(repeat1($._x), optional($.at_line_column), $.UPON, $.MNEMONIC_NAME, optional($.with_clause)),
      seq(repeat1($._x), optional($.at_line_column), $.UPON, $._WORD, optional($.with_clause)),
      seq(repeat1($._x), optional($.at_line_column), $.UPON, $.PRINTER, optional($.with_clause)),
      seq(repeat1($._x), optional($.at_line_column), $.UPON, $.CRT, optional($.with_clause)),
    )),

    at_line_column: $ => choice(
      seq(optional($.kw_AT), $.line_number, $.column_number),
      seq(optional($.kw_AT), $.column_number, $.line_number),
      seq(optional($.kw_AT), $.line_number),
      seq(optional($.kw_AT), $.column_number),
      seq($.kw_AT, field('at', $._simple_value))
    ),

    line_number: $ => seq(
      $.kw_LINE,
      optional($.number),
      $._id_or_lit
    ),

    column_number: $ => choice(
      seq(
        $.kw_COLUMN,
        field('column_x', optional($.number)),
        field('column_y', $._id_or_lit),
      ),
      seq(
        $.kw_POSITION,
        field('position_x', optional($.number)),
        field('position_y', $._id_or_lit),
      ),
    ),

    _id_or_lit: $ => choice(
      $._identifier,
      $._literal
    ),

    with_clause: $ => choice(
      seq(optional($.kw_WITH), $.NO, $.ADVANCING),
      seq($.kw_WITH, repeat1($.disp_attr))
    ),

    disp_attr: $ => choice(
      $.BELL,
      $.BLINK,
      seq($.ERASE, $.EOL),
      seq($.ERASE, $.EOS),
      $.HIGHLIGHT,
      $.LOWLIGHT,
      $.REVERSE_VIDEO,
      $.UNDERLINE,
      $.OVERLINE,
      seq(
        choice($.FOREGROUND_COLOR, $.BACKGROUND_COLOR),
        optional($.kw_IS),
        $._num_or_id_or_lit),
      seq(
        $.SCROLL,
        choice($.UP, $.DOWN),
        optional($.kw_IS), optional($.scroll_lines)),
      $.BLANK_LINE,
      $.BLANK_SCREEN,
    ),

    _num_or_id_or_lit: $ => choice(
      $._identifier,
      $.number,//todo convert this to integer
      $.ZERO
    ),

    scroll_lines: $ => seq(
      optional($.kw_BY),
      $._num_or_id_or_lit,
      optional($.line_or_lines),
    ),

    line_or_lines: $ => choice($.LINE, $.LINES),

    divide_statement: $ => seq(
      $.kw_DIVIDE,
      $._divide_body,
    ),

    _divide_body: $ => seq(
      field('x', $._x),
      choice(
        seq($.kw_INTO, field('into', repeat1($.arithmetic_x))),
        seq($.kw_INTO, field('into', $._x), $.kw_GIVING, field('giving', repeat1($.arithmetic_x))),
        seq($.kw_BY, field('by', $._x), $.kw_GIVING, field('giving', repeat1($.arithmetic_x))),
        seq($.kw_INTO, field('into', $._x), $.kw_GIVING, field('giving', $.arithmetic_x), $.kw_REMAINDER, field('remainder', $.arithmetic_x)),
        seq($.kw_BY, field('by', $._x), $.kw_GIVING, field('giving', $.arithmetic_x), $.kw_REMAINDER, field('remainder', $.arithmetic_x)),
      )
    ),

    evaluate_header: $ => prec.right(seq(
      $.kw_EVALUATE,
      sepBy($.evaluate_subject, optional($.kw_ALSO)),
    )),

    evaluate_subject: $ => choice(
      $.expr,
      $.TRUE,
      $.FALSE,
    ),

    when: $ => prec.right(repeat1(seq($.kw_WHEN, $._evaluate_object_list))),

    _evaluate_object_list: $ => prec.right(sepBy($._evaluate_object, optional($.kw_ALSO))),

    _evaluate_object: $ => choice(
      $.expr,
      $.ANY,
      $.TRUE,
      $.FALSE
    ),

    when_other: $ => $.kw_WHEN_OTHER,

    exit_statement: $ => prec.left(seq(
      $.kw_EXIT,
      optional(choice(
        $.PROGRAM,
        $.PERFORM,
        seq($.PERFORM, $.CYCLE),
        $.SECTION,
        $.PARAGRAPH
      ))
    )),

    goback_statement: $ => $.kw_GOBACK,

    goto_statement: $ => seq(
      $.kw_GO, optional($.kw_TO),
      field('to', repeat($.label)),
      field('depending', optional(seq($.kw_DEPENDING, optional($.kw_ON), $._identifier)))
    ),

    label: $ => choice(
      $.qualified_word,
      seq($._LITERAL, optional(seq($._in_of, $._LITERAL)))
    ),


    if_header: $ => prec(1, seq(
      $.kw_IF,
      field('condition', choice($.expr)),
      optional($.kw_THEN),
    )),

    else_if_header: $ => prec.right(1, seq(
      $.kw_ELSE, $.kw_IF,
      field('condition', choice($.expr)),
      optional($.kw_THEN),
    )),

    else_header: $ => $.kw_ELSE,

    expr: $ => prec.left(choice(
      seq($.NOT, $.expr),
      seq($.expr, choice($.AND, $.OR), $.expr),
      $._expr_bool,
      seq("(", $.expr, ")")
    )),

    _expr_data: $ => $._x,

    _expr_calc: $ => prec(1, choice(
      $._expr_calc_binary,
      $._expr_calc_unary,
      $._expr_data,
      seq("(", $._expr_calc, ")")
    )),

    _expr_calc_binary: $ => choice(
      prec.left(1, seq($._expr_calc, '+', $._expr_calc)),
      prec.left(1, seq($._expr_calc, '-', $._expr_calc)),
      prec.left(2, seq($._expr_calc, '**', $._expr_calc)),
      prec.left(2, seq($._expr_calc, '*', $._expr_calc)),
      prec.left(2, seq($._expr_calc, '/', $._expr_calc)),
      prec.left(3, seq($._expr_calc, '^', $._expr_calc)),
    ),

    _expr_calc_unary: $ => prec(4, choice(
      seq('+', $._expr_calc),
      seq('-', $._expr_calc),
      seq('^', $._expr_calc),
    )),

    _expr_compare: $ => //choice(
      //prec.left(-1, seq($._expr_calc, $.ne, $._expr_calc)),
      //prec.left(-1, seq($._expr_calc, $.eq, $._expr_calc)),
      //prec.left(-1, seq($._expr_calc, $.gt, $._expr_calc)),
      //prec.left(-1, seq($._expr_calc, $.lt, $._expr_calc)),
      //prec.left(-1, seq($._expr_calc, $.ge, $._expr_calc)),
      //prec.left(-1, seq($._expr_calc, $.le, $._expr_calc)),
      //),
      prec.left(-1, seq(
        $._expr_calc,
        $._comparator,
        $._expr_calc,
        repeat(seq(
          choice(
            $.AND_LT,
            $.AND_LE,
            $.AND_GT,
            $.AND_GE,
            $.AND_EQ,
            $.AND_NE,
            $.OR_LT,
            $.OR_LE,
            $.OR_GT,
            $.OR_GE,
            $.OR_EQ,
            $.OR_NE,
          ),
          $._expr_calc
        ))
      )),

    _comparator: $ => choice(
      $.ne, $.eq, $.gt, $.lt, $.ge, $.le
    ),

    _expr_is: $ => prec(1, choice(
      seq($._expr_calc, optional($.kw_IS), choice(
        $.OMITTED,
        $.NUMERIC,
        $.ALPHABETIC,
        $.ALPHABETIC_LOWER,
        $.ALPHABETIC_UPPER,
        $.CLASS_NAME,
        $.POSITIVE,
        $.NEGATIVE,
        $.ZERO,

        $.NOT_OMITTED,
        $.NOT_NUMERIC,
        $.NOT_ALPHABETIC,
        $.NOT_ALPHABETIC_LOWER,
        $.NOT_ALPHABETIC_UPPER,
        $.NOT_CLASS_NAME,
        $.NOT_POSITIVE,
        $.NOT_NEGATIVE,
        $.NOT_ZERO
      ))
    )),

    _expr_bool: $ => choice(
      $._expr_is,
      $._expr_compare,
      $._expr_calc,
      $.is_class,
      $.is_not_class,
    ),

    is_class: $ => prec(1, seq(
      field('x', $._x),
      field('class', $.WORD)
    )),

    is_not_class: $ => prec(1, seq(
      field('x', $._x),
      $.kw_NOT,
      field('class', $.WORD)
    )),

    eq: $ => seq(
      optional($.kw_IS),
      choice($.kw_EQUAL, '='),
      optional($.kw_TO)
    ),

    ge: $ => choice(
      seq(optional($.kw_IS), '>='),
      seq(optional($.kw_IS), $.kw_NOT, '<'),
      seq(optional($.kw_IS), $.kw_GREATER, optional($.kw_THAN), optional($.kw_OR), $.kw_EQUAL, optional($.kw_TO)),
      seq(optional($.kw_IS), $._NOT_LESS, optional($.kw_THAN)),
    ),

    le: $ => choice(
      seq(optional($.kw_IS), '<='),
      seq(optional($.kw_IS), $.kw_NOT, '>'),
      seq(optional($.kw_IS), $.kw_LESS, optional($.kw_THAN), optional($.kw_OR), $.kw_EQUAL, optional($.kw_TO)),
      seq(optional($.kw_IS), $._NOT_GREATER, optional($.kw_THAN)),
    ),

    ne: $ => seq(optional($.kw_IS), $._NOT_EQUAL, optional($.kw_TO)),


    gt: $ => choice(
      seq(optional($.kw_IS), '>'),
      seq(optional($.kw_IS), $.kw_NOT, '<='),
      seq(optional($.kw_IS), $.kw_GREATER, optional($.kw_THAN))
    ),

    lt: $ => choice(
      seq(optional($.kw_IS), '<'),
      seq(optional($.kw_IS), $.kw_NOT, '>='),
      seq(optional($.kw_IS), $.kw_LESS, optional($.kw_THAN))
    ),

    initialize_statement: $ => seq(
      $.kw_INITIALIZE,
      field('x', repeat1($._target_x)),
      field('filler', optional(seq(optional($.kw_WITH), $.FILLER))),
      field('value', optional(choice(
        $.all_to_value,
        $.initialize_category_to_value))),
      field('replacing', optional(seq(
        $.kw_REPLACING,
        repeat1($.initialize_replacing_item)))),
      field('default', optional($.DEFAULT)),
    ),

    all_to_value: $ => seq(
      $.kw_ALL,
      optional($.kw_TO),
      $.kw_VALUE
    ),

    initialize_category_to_value: $ => seq(
      $._initialize_category,
      optional($.kw_TO),
      $.kw_VALUE
    ),

    _initialize_category: $ => choice(
      $.ALPHABETIC,
      $.ALPHANUMERIC,
      $.NUMERIC,
      $.ALPHANUMERIC_EDITED,
      $.NUMERIC_EDITED,
      $.NATIONAL,
      $.NATIONAL_EDITED
    ),

    initialize_replacing_item: $ => seq(
      field('category', $._initialize_category),
      optional($.kw_DATA),
      $.kw_BY,
      field('by', $._x),
    ),

    inspect_statement: $ => seq(
      $.kw_INSPECT,
      field('send', choice(
        $._identifier,
        $._literal,
        $.function_
      )),
      repeat1(choice(
        $.inspect_tallying,
        $.inspect_replacing,
        $.inspect_converting,
      ))
    ),

    inspect_tallying: $ => seq(
      $.kw_TALLYING,
      repeat1(choice(
        field('for', seq($._simple_value, $.kw_FOR)),
        field('character', seq($.kw_CHARACTERS, optional($.inspect_region))),
        field('all', $.ALL),
        field('leading', $.LEADING),
        field('trailing', $.TRAILING),
        field('two', seq($._simple_value, optional($.inspect_region))),
      ))
    ),

    inspect_replacing: $ => seq(
      $.kw_REPLACING,
      repeat1($.replacing_item)
    ),

    replacing_item: $ => choice(
      field('characters_by', seq(
        $.kw_CHARACTERS, $.kw_BY,
        $._simple_value, optional($.inspect_region)
      )),
      field('region', seq(
        optional(choice(
          $.ALL,
          $.LEADING,
          $.FIRST,
          $.TRAILING
        )),
        $.replacing_region
      )),
    ),

    replacing_region: $ => seq(
      field('x', $._simple_value),
      $.kw_BY,
      field('by', $._simple_all_value),
      field('region', optional($.inspect_region))
    ),

    inspect_converting: $ => seq(
      $.kw_CONVERTING,
      field('x', $._simple_value),
      $.kw_TO,
      field('to', $._simple_all_value),
      field('region', optional($.inspect_region))
    ),

    inspect_region: $ => repeat1(seq(
      choice($.BEFORE, $.AFTER),
      optional($.kw_INITIAL),
      field('x', $._x)
    )),

    _simple_all_value: $ => choice(
      $._identifier,
      $._literal
    ),

    merge_statement: $ => seq(
      $.kw_MERGE,
      $._sort_body
    ),

    move_statement: $ => seq(
      $.kw_MOVE,
      $._move_body
    ),

    _move_body: $ => seq(
      optional($.kw_CORRESPONDING),
      field('src', $._x),
      $.kw_TO,
      field('dst', $._target_x_list)
    ),

    _x: $ => choice(
      seq($.kw_LENGTH, optional($.kw_OF), choice(
        $._identifier,
        $._basic_literal,
        $.function_)
      ),
      seq($.kw_ADDRESS, optional($.kw_OF), choice(
        seq(
          choice($.kw_PROGRAM, $.kw_ENTRY),
          choice($._identifier, $._LITERAL)),
        $._identifier,
      )),
      $._literal,
      $.function_,
      $.linage_counter,
      $._identifier,
    ),

    arithmetic_x: $ => seq(
      $._x,
      optional($.ROUNDED)
    ),

    _target_x_list: $ => repeat1($._target_x),
    _target_x: $ => choice(
      $._identifier,
      seq($.kw_ADDRESS, optional($.kw_OF), $._identifier)
    ),

    multiply_statement: $ => seq(
      $.kw_MULTIPLY,
      $._multiply_body,
    ),

    _multiply_body: $ => choice(
      seq(
        field('val1', $._x),
        $.kw_BY,
        field('val2', repeat1($.arithmetic_x)),
      ),
      seq(
        field('val1', $._x),
        $.kw_BY,
        field('val2', $._x),
        $.kw_GIVING,
        field('giving', repeat1($.arithmetic_x)),
      )
    ),

    open_statement: $ => seq(
      $.kw_OPEN,
      repeat1($.open_arg)
    ),

    open_arg: $ => seq(
      field('mode', choice($.INPUT, $.OUTPUT, $.I_O, $.EXTEND)),
      field('sharing', optional(seq(
        $.kw_SHARING,
        optional($.kw_WITH),
        choice(
          seq($.ALL, optional($.kw_OTHER)),
          seq($.NO, optional($.kw_OTHER)),
          seq($.READ, $.ONLY),
        )
      ))),
      field('file_name_list', repeat1($.WORD)),
      field('option', optional(choice(
        seq(optional($.kw_WITH), $.NO, $.REWIND),
        seq(optional($.kw_WITH), $.LOCK)
      )))
    ),

    perform_statement_call_proc: $ => seq(
      $.kw_PERFORM,
      field('procedure', $.perform_procedure),
      field('option', optional($.perform_option)),
    ),

    perform_statement_loop: $ => seq(
      $.kw_PERFORM,
      field('option', optional($.perform_option)),
    ),

    perform_procedure: $ => seq(
      $.label,
      optional(seq($.THRU, $.label)),
    ),

    perform_option: $ => choice(
      $.FOREVER,
      seq(field('times', $._id_or_lit_or_func), $.kw_TIMES),
      seq(field('test', optional($.perform_test)), $.kw_UNTIL, field('until', $.expr)),
      seq(field('test', optional($.perform_test)), $.kw_VARYING, field('varying', sepBy($.perform_varying, $.kw_AFTER)))
    ),

    _id_or_lit_or_func: $ => choice(
      $._identifier,
      $._LITERAL,
      $.function_
    ),

    perform_test: $ => seq(
      optional($.kw_WITH),
      $.kw_TEST,
      choice($.BEFORE, $.AFTER)
    ),

    perform_varying: $ => seq(
      $._identifier,
      $.kw_FROM,
      field('from', $._x),
      $.kw_BY,
      field('by', $._x),
      $.kw_UNTIL,
      field('until', $.expr),
    ),

    _read_statement_header: $ => prec.right(seq(
      $.kw_READ,
      field('file_name', $.WORD),
      field('flag_next', optional(choice($.NEXT, $.PREVIOUS))),
      optional($.kw_RECORD),
      field('into', optional(seq($.kw_INTO, $._identifier))),
      optional($.with_lock),
      field('key', optional(seq(
        $.kw_KEY,
        optional($.kw_IS),
        repeat1($._identifier),
      ))),
    )),

    read_statement: $ => $._read_statement_header,

    with_lock: $ => choice(
      seq($.kw_IGNORING, $.kw_LOCK),
      seq(optional($.kw_WITH), choice(
        $.LOCK,
        seq($.NO, $.LOCK),
        seq($.IGNORE, $.LOCK),
        $.WAIT
      ))
    ),

    at_end: $ => seq(optional($.kw_AT), $.kw_END),
    not_at_end: $ => seq($.kw_NOT, optional($.kw_AT), $.kw_END),

    release_statement: $ => seq(
      $.kw_RELEASE,
      field('record', $.qualified_word),
      field('from', optional(seq($.kw_FROM, $._id_or_lit)))
    ),

    return_statement: $ => seq(
      $.kw_RETURN,
      field('file_name', $.WORD),
      optional($.kw_RECORD),
      field('into', optional(seq($.kw_INTO, $._identifier)))
    ),

    rewrite_statement: $ => seq(
      $.kw_REWRITE,
      field('record', $.qualified_word),
      field('from', optional(seq($.kw_FROM, $._id_or_lit))),
      field('lock', optional(choice($.write_lock, $.write_no_lock))),
    ),

    search_statement: $ => seq(
      $.kw_SEARCH,
      optional(field('all', $.ALL)),
      field('table_name', $.qualified_word),
      field('varying', optional(seq($.VARYING, $._identifier)))
    ),

    set_statement: $ => seq(
      $.kw_SET,
      choice(
        $.set_environment,
        $.set_to,
        $.set_up_down,
        repeat1($.set_to_on_off),
        repeat1($.set_to_true_false),
      )
    ),

    set_environment: $ => seq(
      $.kw_ENVIRONMENT,
      field('environment', $._simple_value),
      optional($.kw_TO),
      field('to', $._simple_value)
    ),

    set_to: $ => choice(
      seq(
        field('from', $._target_x_list),
        $.kw_TO,
        $.kw_ENTRY,
        field('to_entry', $._alnum_or_id)
      ),
      seq(
        field('from', $._target_x_list),
        $.kw_TO,
        field('to', $._x)
      )
    ),

    _alnum_or_id: $ => choice(
      $._identifier,
      $._LITERAL,
    ),

    set_up_down: $ => seq(
      field('x', $._target_x_list),
      choice($.UP, $.DOWN),
      $.kw_BY,
      field('by', $._x)
    ),

    set_to_on_off: $ => seq(
      field('mnemonic_names', repeat1($.MNEMONIC_NAME)),
      $.kw_TO,
      choice($.ON, $.OFF)
    ),

    set_to_true_false: $ => seq(
      field('x', $._target_x_list),
      $.kw_TO,
      choice($.kw_TRUE, $.kw_FALSE)
    ),

    sort_statement: $ => seq(
      $.kw_SORT,
      $._sort_body,
    ),

    _sort_body: $ => prec.right(seq(
      field('x', $.qualified_word),
      field('key_list', repeat($.sort_key)),
      field('duplicates', optional(seq(
        optional($.kw_WITH),
        $.DUPLICATES,
        optional($.kw_IN,),
        $.kw_ORDER
      ))),
      field('collating', optional(seq(
        $._coll_sequence,
        optional($.kw_IS),
        $.qualified_word
      ))),
      field('input', optional(choice(
        $.sort_input_using,
        $.sort_input_procedure
      ))),
      field('output', optional(choice(
        $.sort_output_giving,
        $.sort_output_procedure,
      )))
    )),

    sort_key: $ => seq(
      optional($.kw_ON),
      field('order', choice($.ASCENDING, $.DESCENDING)),
      optional($.kw_KEY),
      optional($.kw_IS),
      field('key_list', repeat($.qualified_word))
    ),

    sort_input_using: $ => seq(
      $.kw_USING,
      repeat1($.WORD)
    ),

    sort_input_procedure: $ => seq(
      $.kw_INPUT,
      $.kw_PROCEDURE,
      optional($.kw_IS),
      $.perform_procedure,
    ),

    sort_output_giving: $ => seq(
      $.kw_GIVING,
      repeat1($.WORD)
    ),

    sort_output_procedure: $ => seq(
      $.kw_OUTPUT,
      $.kw_PROCEDURE,
      optional($.kw_IS),
      $.perform_procedure,
    ),

    string_statement: $ => seq(
      $.kw_STRING,
      field('from', repeat1($.string_item)),
      $.kw_INTO,
      field('into', $._identifier),
      optional($.with_pointer),
    ),

    string_item: $ => choice(
      $._x,
      seq($.DELIMITED, optional($.kw_BY), choice($.SIZE, $._x)),
    ),

    with_pointer: $ => seq(
      optional($.kw_WITH),
      $.kw_POINTER,
      $._identifier
    ),

    subtract_statement: $ => seq(
      $.kw_SUBTRACT,
      $._subtract_body,
    ),

    _subtract_body: $ => choice(
      seq(
        field('x', repeat1($._x)),
        $.kw_FROM,
        choice(
          field('from', repeat1($.arithmetic_x)),
          seq(
            field('from', $._x),
            $.kw_GIVING,
            field('giving', repeat1($.arithmetic_x))
          )
        )
      ),
      seq(
        $.CORRESPONDING,
        field('x', $._identifier),
        $.kw_FROM,
        field('from', $._identifier),
        optional($.ROUNDED),
      )
    ),

    unstring_statement: $ => seq(
      $.kw_UNSTRING,
      field('x', $._identifier),
      optional($.unstring_delimited),
      $.kw_INTO,
      repeat1($.unstring_into_item),
      optional($.with_pointer),
      optional($.unstring_tallying),
    ),

    unstring_delimited: $ => seq(
      $.kw_DELIMITED,
      optional($.kw_BY),
      repeat1($.unstring_delimited_item)
    ),

    unstring_delimited_item: $ => seq(
      optional($.ALL),
      field('x', $._simple_value)
    ),

    unstring_into_item: $ => seq(
      field('x', $._identifier),
      optional(seq(
        $.kw_DELIMITER,
        optional($.kw_IN),
        field('delimiter', $._identifier)
      )),
      optional(seq(
        $.kw_COUNT,
        optional($.kw_IN),
        field('count', $._identifier)
      )),
    ),

    unstring_tallying: $ => seq(
      $.kw_TALLYING,
      optional($.kw_IN),
      field('tallying', $._identifier)
    ),

    use_statement: $ => choice(
      $._use_exception,
      $._use_debugging,
      $._use_reporing
    ),

    _use_exception: $ => seq(
      $.kw_USE,
      optional($.GLOBAL),
      optional($.kw_AFTER),
      optional($.kw_STANDARD),
      choice($.kw_EXCEPTION, $.kw_ERROR),
      optional($.kw_PROCEDURE),
      optional($.kw_ON),
      choice(
        field('file_name_list', repeat1($.WORD)),
        $.INPUT,
        $.OUTPUT,
        $.I_O,
        $.EXTEND
      )
    ),

    _use_debugging: $ => seq(
      $.kw_USE,
      optional($.kw_FOR),
      $.kw_DEBUGGING,
      optional($.kw_ON),
      choice(
        field('procedure_name', $.label),
        seq($.ALL, $.PROCEDURE)
      ),
    ),

    _use_reporing: $ => seq(
      $.kw_USE,
      optional($.GLOBAL),
      $.kw_BEFORE,
      $.kw_REPORTING,
      $._identifier
    ),

    write_statement: $ => seq(
      $._write_statement_header,
    ),

    _write_statement_header: $ => seq(
      $.kw_WRITE,
      field('record_name', $.qualified_word),
      field('from', optional(seq($.kw_FROM, $._id_or_lit))),
      field('lock', optional(choice($.write_lock, $.write_no_lock))),
      field('option', optional($.write_option))
    ),

    write_lock: $ => seq(
      optional($.kw_WITH),
      $.kw_LOCK
    ),

    write_no_lock: $ => seq(
      optional($.kw_WITH),
      $.kw_NO,
      $.kw_LOCK
    ),

    write_option: $ => choice(
      seq(
        choice($.BEFORE, $.AFTER),
        optional($.kw_ADVANCING),
        $._num_or_id_or_lit,
        optional(choice($.kw_LINE, $.kw_LINES))
      ),
      seq(
        choice($.BEFORE, $.AFTER),
        optional($.kw_ADVANCING),
        $.MNEMONIC_NAME,
      ),
      seq(
        choice($.BEFORE, $.AFTER),
        optional($.kw_ADVANCING),
        $.PAGE,
      ),
    ),

    _write_handler: $ => nonempty(
      nonempty($.eop, $.not_eop),
      nonempty($.invalid_key, $.not_invalid_key),
    ),

    eop: $ => prec(1, seq(
      optional($.kw_AT),
      choice($._EOP, $.kw_END_OF_PAGE),
    )),

    not_eop: $ => seq(
      optional(seq(
        $.kw_NOT,
        $.kw_AT)),
      choice($._EOP, $.kw_END_OF_PAGE),
    ),

    invalid_key: $ => seq(
      $.kw_INVALID,
      optional($.kw_KEY),
    ),

    not_invalid_key: $ => seq(
      $.kw_NOT,
      $.kw_INVALID,
      optional($.kw_KEY),
    ),

    next_sentence_statement: $ => seq($.kw_NEXT, $.kw_SENTENCE),

    _simple_value: $ => choice(
      $._identifier,
      $._basic_literal
    ),

    _basic_literal: $ => prec(1, sepBy(
      $._basic_value,
      '&'
    )),

    _basic_value: $ => choice(
      $._LITERAL,
      $.SPACE,
      $.ZERO,
      $.ZEROS,
      $.QUOTE,
      $.HIGH_VALUE,
      $.LOW_VALUE,
      $.TOK_NULL
    ),

    _literal: $ => choice(
      $._basic_literal,
      seq($.ALL, $._basic_value)
    ),

    function_: $ => prec.right(seq($.kw_FUNCTION, choice(
      seq($.CURRENT_DATE_FUNC, optional($.func_refmod)),
      seq($.WHEN_COMPILED_FUNC, optional($.func_refmod)),
      seq($.UPPER_CASE_FUNC, '(', $._exp, ')', optional($.func_refmod)),
      seq($.LOWER_CASE_FUNC, '(', $._exp, ')', optional($.func_refmod)),
      seq($.REVERSE_FUNC, '(', $._exp, ')', optional($.func_refmod)),
      seq($.CONCATENATE_FUNC, '(', $._exp_list, ')', optional($.func_refmod)),
      seq($.SUBSTITUTE_FUNC, '(', $._exp_list, ')', optional($.func_refmod)),
      seq($.SUBSTITUTE_CASE_FUNC, '(', $._exp_list, ')', optional($.func_refmod)),
      seq($.TRIM_FUNCTION, '(', $._trim_args, ')', optional($.func_refmod)),
      seq($.NUMVALC_FUNC, '(', $._numvalc_args, ')'),
      seq($.LOCALE_DT_FUNC, '(', $._locale_dt_args, ')', optional($.func_refmod)),
      seq($.WORD, optional($.func_args)),
    ))),

    func_refmod: $ => choice(
      seq('(', $._exp, ':', ')'),
      seq('(', $._exp, ':', $._exp, ')'),
    ),

    _trim_args: $ => seq(
      $._exp,
      optional(
        choice($.kw_LEADING, $.kw_TRAILING)
      )
    ),

    _numvalc_args: $ => repeat1($._exp),

    _locale_dt_args: $ => seq(
      $._exp,
      optional($.qualified_word)
    ),

    linage_counter: $ => seq(
      $.kw_LINAGE_COUNTER,
      optional(seq($._in_of, $._WORD))
    ),

    func_args: $ => seq(
      '(', $._exp_list, ')'
    ),

    _LITERAL: $ => choice(
      $.number,
      $._string,
    ),

    //todo
    number: $ => choice($.integer, $.decimal),
    integer: $ => /[+-]?[0-9,]+/,
    decimal: $ => /[+-]?[0-9]*\.[0-9]+/,
    _string: $ => choice(
      $.string,
      $.x_string,
      $.n_string,
      $.h_string
    ),

    string: $ => choice(
      /('[^'\n]*')+/,
      /("[^"\n]*")+/,
      $._multiline_string,
    ),

    x_string: $ => choice(
      /X'[^'\n]*'/,
      /X"[^"\n]*"/,
    ),

    h_string: $ => choice(
      /H'[^'\n]*'/,
      /H"[^"\n]*"/,
    ),

    n_string: $ => choice(
      /N'[^'\n]*'/,
      /N"[^"\n]*"/,
      /NC'[^'\n]*'/,
      /NC"[^"\n]*"/,
      /ND'[^'\n]*'/,
      /ND"[^"\n]*"/,
      /NX'[^'\n]*'/,
      /NX"[^"\n]*"/,
    ),

    kw_WRITE: $ => /[wW][rR][iI][tT][eE]/,
    kw_ACCEPT: $ => /[aA][cC][cC][eE][pP][tT]/,
    kw_ACCESS: $ => /[aA][cC][cC][eE][sS][sS]/,
    kw_ADD: $ => /[aA][dD][dD]/,
    kw_ADDRESS: $ => /[aA][dD][dD][rR][eE][sS][sS]/,
    kw_ADVANCING: $ => /[aA][dD][vV][aA][nN][cC][iI][nN][gG]/,
    kw_AFTER: $ => /[aA][fF][tT][eE][rR]/,
    kw_ALL: $ => /[aA][lL][lL]/,
    kw_ALLOCATE: $ => /[aA][lL][lL][oO][cC][aA][tT][eE]/,
    kw_ALPHABET: $ => /[aA][lL][pP][hH][aA][bB][eE][tT]/,
    kw_ALPHABETIC: $ => /[aA][lL][pP][hH][aA][bB][eE][tT][iI][cC]/,
    kw_ALPHABETIC_LOWER: $ => /[aA][lL][pP][hH][aA][bB][eE][tT][iI][cC]-[lL][oO][wW][eE][rR]/,
    kw_ALPHABETIC_UPPER: $ => /[aA][lL][pP][hH][aA][bB][eE][tT][iI][cC]-[uU][pP][pP][eE][rR]/,
    kw_ALPHANUMERIC: $ => /[aA][lL][pP][hH][aA][nN][uU][mM][eE][rR][iI][cC]/,
    kw_ALPHANUMERIC_EDITED: $ => /[aA][lL][pP][hH][aA][nN][uU][mM][eE][rR][iI][cC]-[eE][dD][iI][tT][eE][dD]/,
    kw_ALSO: $ => /[aA][lL][sS][oO]/,
    kw_ALTER: $ => /[aA][lL][tT][eE][rR]/,
    kw_ALTERNATE: $ => /[aA][lL][tT][eE][rR][nN][aA][tT][eE]/,
    kw_AND: $ => /[aA][nN][dD]/,
    kw_ANY: $ => /[aA][nN][yY]/,
    kw_APPLY: $ => /[aA][pP][pP][lL][yY]/,
    kw_ARE: $ => /[aA][rR][eE]/,
    kw_AREA: $ => /[aA][rR][eE][aA]/,
    kw_AREAS: $ => /[aA][rR][eE][aA][sS]/,
    kw_ARGUMENT_NUMBER: $ => /[aA][rR][gG][uU][mM][eE][nN][tT]-[nN][uU][mM][bB][eE][rR]/,
    kw_ARGUMENT_VALUE: $ => /[aA][rR][gG][uU][mM][eE][nN][tT]-[vV][aA][lL][uU][eE]/,
    kw_AS: $ => /[aA][sS]/,
    kw_ASCENDING: $ => /[aA][sS][cC][eE][nN][dD][iI][nN][gG]/,
    kw_ASSIGN: $ => /[aA][sS][sS][iI][gG][nN]/,
    kw_AT: $ => /[aA][tT]/,
    kw_AUTO: $ => /[aA][uU][tT][oO]/,
    kw_AUTOMATIC: $ => /[aA][uU][tT][oO][mM][aA][tT][iI][cC]/,
    kw_BACKGROUND_COLOR: $ => /[bB][aA][cC][kK][gG][rR][oO][uU][nN][dD]-[cC][oO][lL][oO][rR]/,
    kw_BASED: $ => /[bB][aA][sS][eE][dD]/,
    kw_BEFORE: $ => /[bB][eE][fF][oO][rR][eE]/,
    kw_BELL: $ => /[bB][eE][lL][lL]/,
    kw_BINARY: $ => /[bB][iI][nN][aA][rR][yY]/,
    kw_BINARY_C_LONG: $ => /[bB][iI][nN][aA][rR][yY]-[cC]-[lL][oO][nN][gG]/,
    kw_BINARY_CHAR: $ => /[bB][iI][nN][aA][rR][yY]-[cC][hH][aA][rR]/,
    kw_BINARY_DOUBLE: $ => /[bB][iI][nN][aA][rR][yY]-[dD][oO][uU][bB][lL][eE]/,
    kw_BINARY_LONG: $ => /[bB][iI][nN][aA][rR][yY]-[lL][oO][nN][gG]/,
    kw_BINARY_SHORT: $ => /[bB][iI][nN][aA][rR][yY]-[sS][hH][oO][rR][tT]/,
    kw_BLANK: $ => /[bB][lL][aA][nN][kK]/,
    kw_BLANK_LINE: $ => /[bB][lL][aA][nN][kK]-[lL][iI][nN][eE]/,
    kw_BLANK_SCREEN: $ => /[bB][lL][aA][nN][kK]-[sS][cC][rR][eE][eE][nN]/,
    kw_BLINK: $ => /[bB][lL][iI][nN][kK]/,
    kw_BLOCK: $ => /[bB][lL][oO][cC][kK]/,
    kw_BOTTOM: $ => /[bB][oO][tT][tT][oO][mM]/,
    kw_BY: $ => /[bB][yY]/,
    kw_BYTE_LENGTH: $ => /[bB][yY][tT][eE]-[lL][eE][nN][gG][tT][hH]/,
    kw_CALL: $ => /[cC][aA][lL][lL]/,
    kw_CANCEL: $ => /[cC][aA][nN][cC][eE][lL]/,
    kw_CH: $ => /[cC][hH]/,
    kw_CHAINING: $ => /[cC][hH][aA][iI][nN][iI][nN][gG]/,
    kw_CHARACTER: $ => /[cC][hH][aA][rR][aA][cC][tT][eE][rR]/,
    kw_CHARACTERS: $ => /[cC][hH][aA][rR][aA][cC][tT][eE][rR][sS]/,
    kw_CLASS: $ => /[cC][lL][aA][sS][sS]/,
    kw_CLASS_NAME: $ => /[cC][lL][aA][sS][sS]-[nN][aA][mM][eE]/,
    kw_COPY: $ => /[cC][oO][pP][yY]/,
    kw_CLOSE: $ => /[cC][lL][oO][sS][eE]/,
    kw_CLOSE_NOFEED: $ => /[cC][lL][oO][sS][eE]-[nN][oO][fF][eE][eE][dD]/,
    kw_CODE: $ => /[cC][oO][dD][eE]/,
    kw_CODE_SET: $ => /[cC][oO][dD][eE]-[sS][eE][tT]/,
    kw_COLLATING: $ => /[cC][oO][lL][lL][aA][tT][iI][nN][gG]/,
    kw_COL: $ => /[cC][oO][lL]/,
    kw_COLS: $ => /[cC][oO][lL][sS]/,
    kw_COLUMN: $ => /[cC][oO][lL][uU][mM][nN]/,
    kw_COLUMNS: $ => /[cC][oO][lL][uU][mM][nN][sS]/,
    kw_COMMA: $ => /[cC][oO][mM][mM][aA]/,
    kw_COMMAND_LINE: $ => /[cC][oO][mM][mM][aA][nN][dD]-[lL][iI][nN][eE]/,
    _COMMA_DELIM: $ => /,+/,
    kw_COMMIT: $ => /[cC][oO][mM][mM][iI][tT]/,
    kw_COMMITMENT_CONTROL: $ => /[cC][oO][mM][mM][iI][tT][mM][eE][nN][tT]-[cC][oO][nN][tT][rR][oO][lL]/,
    kw_COMMON: $ => /[cC][oO][mM][mM][oO][nN]/,
    kw_COMP: $ => /[cC][oO][mM][pP]/,
    kw_COMPUTE: $ => /[cC][oO][mM][pP][uU][tT][eE]/,
    kw_COMP_1: $ => /[cC][oO][mM][pP]-1/,
    kw_COMP_2: $ => /[cC][oO][mM][pP]-2/,
    kw_COMP_3: $ => /[cC][oO][mM][pP]-3/,
    kw_COMP_4: $ => /[cC][oO][mM][pP]-4/,
    kw_COMP_5: $ => /[cC][oO][mM][pP]-5/,
    kw_COMP_X: $ => /[cC][oO][mM][pP]-[xX]/,
    kw_CONCATENATE_FUNC: $ => /[cC][oO][nN][cC][aA][tT][eE][nN][aA][tT][eE]-[fF][uU][nN][cC]/,
    kw_CONFIGURATION: $ => /[cC][oO][nN][fF][iI][gG][uU][rR][aA][tT][iI][oO][nN]/,
    kw_CONSTANT: $ => /[cC][oO][nN][sS][tT][aA][nN][tT]/,
    kw_CONTAINS: $ => /[cC][oO][nN][tT][aA][iI][nN][sS]/,
    kw_CONTENT: $ => /[cC][oO][nN][tT][eE][nN][tT]/,
    kw_CONTINUE: $ => /[cC][oO][nN][tT][iI][nN][uU][eE]/,
    kw_CONTROL: $ => /[cC][oO][nN][tT][rR][oO][lL]/,
    kw_CONTROLS: $ => /[cC][oO][nN][tT][rR][oO][lL][sS]/,
    kw_CONTROL_FOOTING: $ => /[cC][oO][nN][tT][rR][oO][lL]-[fF][oO][oO][tT][iI][nN][gG]/,
    kw_CONTROL_HEADING: $ => /[cC][oO][nN][tT][rR][oO][lL]-[hH][eE][aA][dD][iI][nN][gG]/,
    kw_CONVERTING: $ => /[cC][oO][nN][vV][eE][rR][tT][iI][nN][gG]/,
    kw_CORE_INDEX: $ => /[cC][oO][rR][eE]-[iI][nN][dD][eE][xX]/,
    kw_CORRESPONDING: $ => /[cC][oO][rR][rR]([eE][sS][pP][oO][nN][dD][iI][nN][gG])?/,
    kw_COUNT: $ => /[cC][oO][uU][nN][tT]/,
    kw_CRT: $ => /[cC][rR][tT]/,
    kw_CURRENCY: $ => /[cC][uU][rR][rR][eE][nN][cC][yY]/,
    kw_CURRENT_DATE_FUNC: $ => /[cC][uU][rR][rR][eE][nN][tT]-[dD][aA][tT][eE]-[fF][uU][nN][cC]/,
    kw_CURSOR: $ => /[cC][uU][rR][sS][oO][rR]/,
    kw_CYCLE: $ => /[cC][yY][cC][lL][eE]/,
    kw_CYL_OVERFLOW: $ => /[cC][yY][lL]-[oO][vV][eE][rR][fF][lL][oO][wW]/,
    kw_DATA: $ => /[dD][aA][tT][aA]/,
    kw_DATE: $ => /[dD][aA][tT][eE]/,
    kw_DAY: $ => /[dD][aA][yY]/,
    kw_DAY_OF_WEEK: $ => /[dD][aA][yY]-[oO][fF]-[wW][eE][eE][kK]/,
    kw_DE: $ => /[dD][eE]/,
    kw_DEBUGGING: $ => /[dD][eE][bB][uU][gG][gG][iI][nN][gG]/,
    kw_DECIMAL_POINT: $ => /[dD][eE][cC][iI][mM][aA][lL]-[pP][oO][iI][nN][tT]/,
    kw_DECLARATIVES: $ => /[dD][eE][cC][lL][aA][rR][aA][tT][iI][vV][eE][sS]/,
    kw_DEFAULT: $ => /[dD][eE][fF][aA][uU][lL][tT]/,
    kw_DELETE: $ => /[dD][eE][lL][eE][tT][eE]/,
    kw_DELIMITED: $ => /[dD][eE][lL][iI][mM][iI][tT][eE][dD]/,
    kw_DELIMITER: $ => /[dD][eE][lL][iI][mM][iI][tT][eE][rR]/,
    kw_DEPENDING: $ => /[dD][eE][pP][eE][nN][dD][iI][nN][gG]/,
    kw_DESCENDING: $ => /[dD][eE][sS][cC][eE][nN][dD][iI][nN][gG]/,
    kw_DETAIL: $ => /[dD][eE][tT][aA][iI][lL]/,
    kw_DISK: $ => /[dD][iI][sS][kK]/,
    kw_DISPLAY: $ => /[dD][iI][sS][pP][lL][aA][yY]/,
    kw_DIVIDE: $ => /[dD][iI][vV][iI][dD][eE]/,
    kw_DIVISION: $ => /[dD][iI][vV][iI][sS][iI][oO][nN]/,
    kw_DOWN: $ => /[dD][oO][wW][nN]/,
    kw_DUPLICATES: $ => /[dD][uU][pP][lL][iI][cC][aA][tT][eE][sS]/,
    kw_DYNAMIC: $ => /[dD][yY][nN][aA][mM][iI][cC]/,
    kw_EBCDIC: $ => /[eE][bB][cC][dD][iI][cC]/,
    kw_ELSE: $ => /[eE][lL][sS][eE]/,
    kw_END: $ => /[eE][nN][dD]/,
    kw_END_ACCEPT: $ => /[eE][nN][dD]-[aA][cC][cC][eE][pP][tT]/,
    kw_END_ADD: $ => /[eE][nN][dD]-[aA][dD][dD]/,
    kw_END_CALL: $ => /[eE][nN][dD]-[cC][aA][lL][lL]/,
    kw_END_COMPUTE: $ => /[eE][nN][dD]-[cC][oO][mM][pP][uU][tT][eE]/,
    kw_END_DELETE: $ => /[eE][nN][dD]-[dD][eE][lL][eE][tT][eE]/,
    kw_END_DISPLAY: $ => /[eE][nN][dD]-[dD][iI][sS][pP][lL][aA][yY]/,
    kw_END_DIVIDE: $ => /[eE][nN][dD]-[dD][iI][vV][iI][dD][eE]/,
    kw_END_EVALUATE: $ => /[eE][nN][dD]-[eE][vV][aA][lL][uU][aA][tT][eE]/,
    kw_END_FUNCTION: $ => /[eE][nN][dD]-[fF][uU][nN][cC][tT][iI][oO][nN]/,
    kw_END_IF: $ => /[eE][nN][dD]-[iI][fF]/,
    kw_END_MULTIPLY: $ => /[eE][nN][dD]-[mM][uU][lL][tT][iI][pP][lL][yY]/,
    kw_END_OF_PAGE: $ => /[eE][nN][dD]-[oO][fF]-[pP][aA][gG][eE]/,
    kw_END_PERFORM: $ => /[eE][nN][dD]-[pP][eE][rR][fF][oO][rR][mM]/,
    kw_END_PROGRAM: $ => /[eE][nN][dD][ \t]+[pP][rR][oO][gG][rR][aA][mM]/,
    kw_END_READ: $ => /[eE][nN][dD]-[rR][eE][aA][dD]/,
    kw_END_RETURN: $ => /[eE][nN][dD]-[rR][eE][tT][uU][rR][nN]/,
    kw_END_REWRITE: $ => /[eE][nN][dD]-[rR][eE][wW][rR][iI][tT][eE]/,
    kw_END_SEARCH: $ => /[eE][nN][dD]-[sS][eE][aA][rR][cC][hH]/,
    kw_END_START: $ => /[eE][nN][dD]-[sS][tT][aA][rR][tT]/,
    kw_END_STRING: $ => /[eE][nN][dD]-[sS][tT][rR][iI][nN][gG]/,
    kw_END_SUBTRACT: $ => /[eE][nN][dD]-[sS][uU][bB][tT][rR][aA][cC][tT]/,
    kw_END_UNSTRING: $ => /[eE][nN][dD]-[uU][nN][sS][tT][rR][iI][nN][gG]/,
    kw_END_WRITE: $ => /[eE][nN][dD]-[wW][rR][iI][tT][eE]/,
    kw_ENTRY: $ => /[eE][nN][tT][rR][yY]/,
    kw_ENVIRONMENT: $ => /[eE][nN][vV][iI][rR][oO][nN][mM][eE][nN][tT]/,
    kw_ENVIRONMENT_NAME: $ => /[eE][nN][vV][iI][rR][oO][nN][mM][eE][nN][tT]-[nN][aA][mM][eE]/,
    kw_ENVIRONMENT_VALUE: $ => /[eE][nN][vV][iI][rR][oO][nN][mM][eE][nN][tT]-[vV][aA][lL][uU][eE]/,
    kw_EOL: $ => /[eE][oO][lL]/,
    _EOP: $ => /([aA][tT][ \t\n]+)?([eE][oO][pP]|[eE][nN][dD]-[oO][fF]-[pP][aA][gG][eE])/,
    kw_EOS: $ => /[eE][oO][sS]/,
    kw_EQUAL: $ => /[eE][qQ][uU][aA][lL]/,
    kw_EQUALS: $ => /[eE][qQ][uU][aA][lL][sS]/,
    kw_ERASE: $ => /[eE][rR][aA][sS][eE]/,
    kw_ERROR: $ => /[eE][rR][rR][oO][rR]/,
    kw_ESCAPE: $ => /[eE][sS][cC][aA][pP][eE]/,
    kw_EVALUATE: $ => /[eE][vV][aA][lL][uU][aA][tT][eE]/,
    kw_EVENT_STATUS: $ => /[eE][vV][eE][nN][tT]-[sS][tT][aA][tT][uU][sS]/,
    kw_EXCEPTION: $ => /[eE][xX][cC][eE][pP][tT][iI][oO][nN]/,
    kw_EXCLUSIVE: $ => /[eE][xX][cC][lL][uU][sS][iI][vV][eE]/,
    kw_EXIT: $ => /[eE][xX][iI][tT]/,
    kw_EXTEND: $ => /[eE][xX][tT][eE][nN][dD]/,
    kw_EXTERNAL: $ => /[eE][xX][tT][eE][rR][nN][aA][lL]/,
    kw_FD: $ => /[fF][dD]/,
    kw_FILE_CONTROL: $ => /[fF][iI][lL][eE]-[cC][oO][nN][tT][rR][oO][lL]/,
    kw_FILE_ID: $ => /[fF][iI][lL][eE]-[iI][dD]/,
    kw_FILLER: $ => /[fF][iI][lL][lL][eE][rR]/,
    kw_FINAL: $ => /[fF][iI][nN][aA][lL]/,
    kw_FIRST: $ => /[fF][iI][rR][sS][tT]/,
    kw_FOOTING: $ => /[fF][oO][oO][tT][iI][nN][gG]/,
    kw_FOR: $ => /[fF][oO][rR]/,
    kw_FOREGROUND_COLOR: $ => /[fF][oO][rR][eE][gG][rR][oO][uU][nN][dD]-[cC][oO][lL][oO][rR]/,
    kw_FOREVER: $ => /[fF][oO][rR][eE][vV][eE][rR]/,
    kw_FORMS_OVERLAY: $ => /[fF][oO][rR][mM][sS]-[oO][vV][eE][rR][lL][aA][yY]/,
    kw_FREE: $ => /[fF][rR][eE][eE]/,
    kw_FROM: $ => /[fF][rR][oO][mM]/,
    kw_FULL: $ => /[fF][uU][lL][lL]/,
    kw_FUNCTION: $ => /[fF][uU][nN][cC][tT][iI][oO][nN]/,
    kw_FUNCTION_ID: $ => /[fF][uU][nN][cC][tT][iI][oO][nN]-[iI][dD]/,
    kw_FUNCTION_NAME: $ => /[fF][uU][nN][cC][tT][iI][oO][nN]-[nN][aA][mM][eE]/,
    kw_GE: $ => /[gG][eE]/,
    kw_GENERATE: $ => /[gG][eE][nN][eE][rR][aA][tT][eE]/,
    kw_GIVING: $ => /[gG][iI][vV][iI][nN][gG]/,
    kw_GLOBAL: $ => /[gG][lL][oO][bB][aA][lL]/,
    kw_GO: $ => /[gG][oO]/,
    kw_GOBACK: $ => /[gG][oO][bB][aA][cC][kK]/,
    kw_GREATER: $ => /[gG][rR][eE][aA][tT][eE][rR]/,
    kw_GROUP: $ => /[gG][rR][oO][uU][pP]/,
    kw_HEADING: $ => /[hH][eE][aA][dD][iI][nN][gG]/,
    kw_HIGHLIGHT: $ => /[hH][iI][gG][hH][lL][iI][gG][hH][tT]/,
    _HIGH_VALUE: $ => choice(
      'high-value', 'high-Value', 'high-VALUE',
      'High-value', 'High-Value', 'High-VALUE',
      'HIGH-value', 'HIGH-Value', 'HIGH-VALUE',
      'high-values', 'high-Values', 'high-VALUES',
      'High-values', 'High-Values', 'High-VALUES',
      'HIGH-values', 'HIGH-Values', 'HIGH-VALUES',
    ),
    kw_IDENTIFICATION: $ => /[iI][dD][eE][nN][tT][iI][fF][iI][cC][aA][tT][iI][oO][nN]/,
    kw_IF: $ => /[iI][fF]/,
    kw_IGNORE: $ => /[iI][gG][nN][oO][rR][eE]/,
    kw_IGNORING: $ => /[iI][gG][nN][oO][rR][iI][nN][gG]/,
    kw_IN: $ => /[iI][nN]/,
    kw_INDEX: $ => /[iI][nN][dD][eE][xX]/,
    kw_INDEXED: $ => /[iI][nN][dD][eE][xX][eE][dD]/,
    kw_INDICATE: $ => /[iI][nN][dD][iI][cC][aA][tT][eE]/,
    kw_INITIALIZE: $ => /[iI][nN][iI][tT][iI][aA][lL][iI][zZ][eE]/,
    kw_INITIALIZED: $ => /[iI][nN][iI][tT][iI][aA][lL][iI][zZ][eE][dD]/,
    kw_INITIATE: $ => /[iI][nN][iI][tT][iI][aA][tT][eE]/,
    kw_INPUT: $ => /[iI][nN][pP][uU][tT]/,
    kw_INPUT_OUTPUT: $ => /[iI][nN][pP][uU][tT]-[oO][uU][tT][pP][uU][tT]/,
    kw_INSPECT: $ => /[iI][nN][sS][pP][eE][cC][tT]/,
    kw_INTO: $ => /[iI][nN][tT][oO]/,
    kw_INTRINSIC: $ => /[iI][nN][tT][rR][iI][nN][sS][iI][cC]/,
    kw_INVALID: $ => /[iI][nN][vV][aA][lL][iI][dD]/,
    kw_INVALID_KEY: $ => /[iI][nN][vV][aA][lL][iI][dD]-[kK][eE][yY]/,
    kw_IS: $ => /[iI][sS]/,
    kw_I_O: $ => /[iI]-[oO]/,
    kw_I_O_CONTROL: $ => /[iI]-[oO]-[cC][oO][nN][tT][rR][oO][lL]/,
    kw_JUST: $ => /[jJ][uU][sS][tT]/,
    kw_JUSTIFIED: $ => /[jJ][uU][sS][tT][iI][fF][iI][eE][dD]/,
    kw_KEY: $ => /[kK][eE][yY]/,
    kw_LABEL: $ => /[lL][aA][bB][eE][lL]/,
    kw_LAST: $ => /[lL][aA][sS][tT]/,
    kw_LAST_DETAIL: $ => /[lL][aA][sS][tT]-[dD][eE][tT][aA][iI][lL]/,
    kw_LE: $ => /[lL][eE]/,
    kw_LEADING: $ => /[lL][eE][aA][dD][iI][nN][gG]/,
    kw_LEFT: $ => /[lL][eE][fF][tT]/,
    kw_LENGTH: $ => /[lL][eE][nN][gG][tT][hH]/,
    kw_LESS: $ => /[lL][eE][sS][sS]/,
    kw_LEVEL_NUMBER_WORD: $ => /[lL][eE][vV][eE][lL]-[nN][uU][mM][bB][eE][rR]-[wW][oO][rR][dD]/,
    kw_LEVEL88_NUMBER_WORD: $ => /[lL][eE][vV][eE][lL]88-[nN][uU][mM][bB][eE][rR]-[wW][oO][rR][dD]/,
    kw_LIMIT: $ => /[lL][iI][mM][iI][tT]/,
    kw_LIMITS: $ => /[lL][iI][mM][iI][tT][sS]/,
    kw_LINAGE: $ => /[lL][iI][nN][aA][gG][eE]/,
    kw_LINAGE_COUNTER: $ => /[lL][iI][nN][aA][gG][eE]-[cC][oO][uU][nN][tT][eE][rR]/,
    kw_LINE: $ => /[lL][iI][nN][eE]/,
    kw_LINES: $ => /[lL][iI][nN][eE][sS]/,
    kw_LINKAGE: $ => /[lL][iI][nN][kK][aA][gG][eE]/,
    kw_LOCALE: $ => /[lL][oO][cC][aA][lL][eE]/,
    kw_LOCALE_DT_FUNC: $ => /[lL][oO][cC][aA][lL][eE]-[dD][tT]-[fF][uU][nN][cC]/,
    kw_LOCAL_STORAGE: $ => /[lL][oO][cC][aA][lL]-[sS][tT][oO][rR][aA][gG][eE]/,
    kw_LOCK: $ => /[lL][oO][cC][kK]/,
    kw_LOWER_CASE_FUNC: $ => /[lL][oO][wW][eE][rR]-[cC][aA][sS][eE]-[fF][uU][nN][cC]/,
    kw_LOWLIGHT: $ => /[lL][oO][wW][lL][iI][gG][hH][tT]/,
    _LOW_VALUE: $ => choice(
      'low-value', 'low-Value', 'low-VALUE',
      'Low-value', 'Low-Value', 'Low-VALUE',
      'LOW-value', 'LOW-Value', 'LOW-VALUE',
      'low-values', 'low-Values', 'low-VALUES',
      'Low-values', 'Low-Values', 'Low-VALUES',
      'LOW-values', 'LOW-Values', 'LOW-VALUES',
    ),
    kw_MANUAL: $ => /[mM][aA][nN][uU][aA][lL]/,
    kw_MEMORY: $ => /[mM][eE][mM][oO][rR][yY]/,
    kw_MERGE: $ => /[mM][eE][rR][gG][eE]/,
    kw_MINUS: $ => /[mM][iI][nN][uU][sS]/,
    //todo
    kw_MNEMONIC_NAME: $ => /[sS][wW]\-[0-9]/,
    kw_MODE: $ => /[mM][oO][dD][eE]/,
    kw_MOVE: $ => /[mM][oO][vV][eE]/,
    kw_MULTIPLE: $ => /[mM][uU][lL][tT][iI][pP][lL][eE]/,
    kw_MULTIPLY: $ => /[mM][uU][lL][tT][iI][pP][lL][yY]/,
    kw_NATIONAL: $ => /[nN][aA][tT][iI][oO][nN][aA][lL]/,
    kw_NATIONAL_EDITED: $ => /[nN][aA][tT][iI][oO][nN][aA][lL]-[eE][dD][iI][tT][eE][dD]/,
    kw_NATIVE: $ => /[nN][aA][tT][iI][vV][eE]/,
    kw_NEGATIVE: $ => /[nN][eE][gG][aA][tT][iI][vV][eE]/,
    kw_NEXT: $ => /[nN][eE][xX][tT]/,
    kw_NEXT_SENTENCE: $ => /[nN][eE][xX][tT]-[sS][eE][nN][tT][eE][nN][cC][eE]/,
    kw_NO: $ => /[nN][oO]/,
    kw_NOMINAL: $ => /[nN][oO][mM][iI][nN][aA][lL]/,
    kw_NOT: $ => /[nN][oO][tT]/,
    kw_NOT_END: $ => /[nN][oO][tT]-[eE][nN][dD]/,
    kw_NOT_EOP: $ => /[nN][oO][tT][ \t\n]+([aA][tT][ \t\n]+)?([eE][oO][pP]|[eE][nN][dD]-[oO][fF]-[pP][aA][gG][eE])/,
    kw_NOT_EXCEPTION: $ => /[nN][oO][tT]-[eE][xX][cC][eE][pP][tT][iI][oO][nN]/,
    kw_NOT_INVALID_KEY: $ => /[nN][oO][tT]-[iI][nN][vV][aA][lL][iI][dD]-[kK][eE][yY]/,
    kw_NOT_OVERFLOW: $ => /[nN][oO][tT]-[oO][vV][eE][rR][fF][lL][oO][wW]/,
    kw_NOT_SIZE_ERROR: $ => /[nN][oO][tT]-[sS][iI][zZ][eE]-[eE][rR][rR][oO][rR]/,
    //_NO_ADVANCING: $ => /[nN][oO]-[aA][dD][vV][aA][nN][cC][iI][nN][gG]/,
    kw_NUMBER: $ => /[nN][uU][mM][bB][eE][rR]/,
    kw_NUMBERS: $ => /[nN][uU][mM][bB][eE][rR][sS]/,
    kw_NUMERIC: $ => /[nN][uU][mM][eE][rR][iI][cC]/,
    kw_NUMERIC_EDITED: $ => /[nN][uU][mM][eE][rR][iI][cC]-[eE][dD][iI][tT][eE][dD]/,
    kw_NUMVALC_FUNC: $ => /[nN][uU][mM][vV][aA][lL][cC]-[fF][uU][nN][cC]/,
    kw_OBJECT_COMPUTER: $ => /[oO][bB][jJ][eE][cC][tT]-[cC][oO][mM][pP][uU][tT][eE][rR]/,
    kw_OCCURS: $ => /[oO][cC][cC][uU][rR][sS]/,
    kw_OF: $ => /[oO][fF]/,
    kw_OFF: $ => /[oO][fF][fF]/,
    kw_OMITTED: $ => /[oO][mM][iI][tT][tT][eE][dD]/,
    kw_ON: $ => /[oO][nN]/,
    kw_ONLY: $ => /[oO][nN][lL][yY]/,
    kw_OPEN: $ => /[oO][pP][eE][nN]/,
    kw_OPTIONAL: $ => /[oO][pP][tT][iI][oO][nN][aA][lL]/,
    kw_OR: $ => /[oO][rR]/,
    kw_ORDER: $ => /[oO][rR][dD][eE][rR]/,
    kw_ORGANIZATION: $ => /[oO][rR][gG][aA][nN][iI][zZ][aA][tT][iI][oO][nN]/,
    kw_OTHER: $ => /[oO][tT][hH][eE][rR]/,
    kw_OUTPUT: $ => /[oO][uU][tT][pP][uU][tT]/,
    kw_OVERFLOW: $ => /[oO][vV][eE][rR][fF][lL][oO][wW]/,
    kw_OVERLINE: $ => /[oO][vV][eE][rR][lL][iI][nN][eE]/,
    kw_PACKED_DECIMAL: $ => /[pP][aA][cC][kK][eE][dD]-[dD][eE][cC][iI][mM][aA][lL]/,
    kw_PADDING: $ => /[pP][aA][dD][dD][iI][nN][gG]/,
    kw_PAGE: $ => /[pP][aA][gG][eE]/,
    kw_PAGE_FOOTING: $ => /[pP][aA][gG][eE]-[fF][oO][oO][tT][iI][nN][gG]/,
    kw_PAGE_HEADING: $ => /[pP][aA][gG][eE]-[hH][eE][aA][dD][iI][nN][gG]/,
    kw_PARAGRAPH: $ => /[pP][aA][rR][aA][gG][rR][aA][pP][hH]/,
    kw_PERFORM: $ => /[pP][eE][rR][fF][oO][rR][mM]/,
    kw_PIC: $ => /[pP][iI][cC]/,
    kw_PICTURE: $ => /[pP][iI][cC][tT][uU][rR][eE]/,
    kw_PLUS: $ => /[pP][lL][uU][sS]/,
    kw_POINTER: $ => /[pP][oO][iI][nN][tT][eE][rR]/,
    kw_POSITION: $ => /[pP][oO][sS][iI][tT][iI][oO][nN]/,
    kw_POSITIVE: $ => /[pP][oO][sS][iI][tT][iI][vV][eE]/,
    kw_PRESENT: $ => /[pP][rR][eE][sS][eE][nN][tT]/,
    kw_PREVIOUS: $ => /[pP][rR][eE][vV][iI][oO][uU][sS]/,
    kw_PRINTER: $ => /[pP][rR][iI][nN][tT][eE][rR]/,
    kw_PRINTING: $ => /[pP][rR][iI][nN][tT][iI][nN][gG]/,
    kw_PROCEDURE: $ => /[pP][rR][oO][cC][eE][dD][uU][rR][eE]/,
    kw_PROCEDURES: $ => /[pP][rR][oO][cC][eE][dD][uU][rR][eE][sS]/,
    kw_PROCEED: $ => /[pP][rR][oO][cC][eE][eE][dD]/,
    kw_PROGRAM: $ => /[pP][rR][oO][gG][rR][aA][mM]/,
    kw_PROGRAM_ID: $ => /[pP][rR][oO][gG][rR][aA][mM]-[iI][dD]/,
    kw_PROGRAM_NAME: $ => /[pP][rR][oO][gG][rR][aA][mM]-[nN][aA][mM][eE]/,
    kw_PROGRAM_POINTER: $ => /[pP][rR][oO][gG][rR][aA][mM]-[pP][oO][iI][nN][tT][eE][rR]/,
    kw_PROMPT: $ => /[pP][rR][oO][mM][pP][tT]/,
    _QUOTE: $ => choice('quote', 'QUOTE', 'Quote', 'quotes', 'QUOTES', 'Quotes'),
    kw_RANDOM: $ => /[rR][aA][nN][dD][oO][mM]/,
    kw_RD: $ => /[rR][dD]/,
    kw_READ: $ => /[rR][eE][aA][dD]/,
    kw_RECORD: $ => /[rR][eE][cC][oO][rR][dD]/,
    kw_RECORDING: $ => /[rR][eE][cC][oO][rR][dD][iI][nN][gG]/,
    kw_RECORDS: $ => /[rR][eE][cC][oO][rR][dD][sS]/,
    kw_RECURSIVE: $ => /[rR][eE][cC][uU][rR][sS][iI][vV][eE]/,
    kw_REDEFINES: $ => /[rR][eE][dD][eE][fF][iI][nN][eE][sS]/,
    kw_REEL: $ => /[rR][eE][eE][lL]/,
    kw_REFERENCE: $ => /[rR][eE][fF][eE][rR][eE][nN][cC][eE]/,
    kw_RELATIVE: $ => /[rR][eE][lL][aA][tT][iI][vV][eE]/,
    kw_RELEASE: $ => /[rR][eE][lL][eE][aA][sS][eE]/,
    kw_REMAINDER: $ => /[rR][eE][mM][aA][iI][nN][dD][eE][rR]/,
    kw_REMOVAL: $ => /[rR][eE][mM][oO][vV][aA][lL]/,
    kw_RENAMES: $ => /[rR][eE][nN][aA][mM][eE][sS]/,
    kw_REPLACING: $ => /[rR][eE][pP][lL][aA][cC][iI][nN][gG]/,
    kw_REPORT: $ => /[rR][eE][pP][oO][rR][tT]/,
    kw_REPORTING: $ => /[rR][eE][pP][oO][rR][tT][iI][nN][gG]/,
    kw_REPORTS: $ => /[rR][eE][pP][oO][rR][tT][sS]/,
    kw_REPORT_FOOTING: $ => /[rR][eE][pP][oO][rR][tT]-[fF][oO][oO][tT][iI][nN][gG]/,
    kw_REPORT_HEADING: $ => /[rR][eE][pP][oO][rR][tT]-[hH][eE][aA][dD][iI][nN][gG]/,
    kw_REPOSITORY: $ => /[rR][eE][pP][oO][sS][iI][tT][oO][rR][yY]/,
    kw_REQUIRED: $ => /[rR][eE][qQ][uU][iI][rR][eE][dD]/,
    kw_RESERVE: $ => /[rR][eE][sS][eE][rR][vV][eE]/,
    kw_RETURN: $ => /[rR][eE][tT][uU][rR][nN]/,
    kw_RETURNING: $ => /[rR][eE][tT][uU][rR][nN][iI][nN][gG]/,
    kw_REVERSE_FUNC: $ => /[rR][eE][vV][eE][rR][sS][eE]-[fF][uU][nN][cC]/,
    kw_REVERSE_VIDEO: $ => /[rR][eE][vV][eE][rR][sS][eE]-[vV][iI][dD][eE][oO]/,
    kw_REWIND: $ => /[rR][eE][wW][iI][nN][dD]/,
    kw_REWRITE: $ => /[rR][eE][wW][rR][iI][tT][eE]/,
    kw_RIGHT: $ => /[rR][iI][gG][hH][tT]/,
    kw_ROLLBACK: $ => /[rR][oO][lL][lL][bB][aA][cC][kK]/,
    kw_ROUNDED: $ => /[rR][oO][uU][nN][dD][eE][dD]/,
    kw_RUN: $ => /[rR][uU][nN]/,
    kw_SAME: $ => /[sS][aA][mM][eE]/,
    kw_SCREEN: $ => /[sS][cC][rR][eE][eE][nN]/,
    kw_SCREEN_CONTROL: $ => /[sS][cC][rR][eE][eE][nN]-[cC][oO][nN][tT][rR][oO][lL]/,
    kw_SCROLL: $ => /[sS][cC][rR][oO][lL][lL]/,
    kw_SD: $ => /[sS][dD]/,
    kw_SEARCH: $ => /[sS][eE][aA][rR][cC][hH]/,
    kw_SECTION: $ => /[sS][eE][cC][tT][iI][oO][nN]/,
    kw_SECURE: $ => /[sS][eE][cC][uU][rR][eE]/,
    kw_SEGMENT_LIMIT: $ => /[sS][eE][gG][mM][eE][nN][tT]-[lL][iI][mM][iI][tT]/,
    kw_SELECT: $ => /[sS][eE][lL][eE][cC][tT]/,
    _SEMI_COLON: $ => /;+/,
    kw_SENTENCE: $ => /[sS][eE][nN][tT][eE][nN][cC][eE]/,
    kw_SEPARATE: $ => /[sS][eE][pP][aA][rR][aA][tT][eE]/,
    kw_SEQUENCE: $ => /[sS][eE][qQ][uU][eE][nN][cC][eE]/,
    kw_SEQUENTIAL: $ => /[sS][eE][qQ][uU][eE][nN][tT][iI][aA][lL]/,
    kw_SET: $ => /[sS][eE][tT]/,
    kw_SHARING: $ => /[sS][hH][aA][rR][iI][nN][gG]/,
    kw_SIGN: $ => /[sS][iI][gG][nN]/,
    kw_SIGNED: $ => /[sS][iI][gG][nN][eE][dD]/,
    kw_SIGNED_INT: $ => /[sS][iI][gG][nN][eE][dD]-[iI][nN][tT]/,
    kw_SIGNED_LONG: $ => /[sS][iI][gG][nN][eE][dD]-[lL][oO][nN][gG]/,
    kw_SIGNED_SHORT: $ => /[sS][iI][gG][nN][eE][dD]-[sS][hH][oO][rR][tT]/,
    kw_SIZE: $ => /[sS][iI][zZ][eE]/,
    kw_SIZE_ERROR: $ => /[sS][iI][zZ][eE]-[eE][rR][rR][oO][rR]/,
    kw_SORT: $ => /[sS][oO][rR][tT]/,
    kw_SORT_MERGE: $ => /[sS][oO][rR][tT]-[mM][eE][rR][gG][eE]/,
    kw_SOURCE: $ => /[sS][oO][uU][rR][cC][eE]/,
    kw_SOURCE_COMPUTER: $ => /[sS][oO][uU][rR][cC][eE]-[cC][oO][mM][pP][uU][tT][eE][rR]/,
    _SPACE: $ => choice('space', 'SPACE', 'Space', 'spaces', 'SPACES', 'Spaces'),
    kw_SPECIAL_NAMES: $ => /[sS][pP][eE][cC][iI][aA][lL]-[nN][aA][mM][eE][sS]/,
    kw_STANDARD: $ => /[sS][tT][aA][nN][dD][aA][rR][dD]/,
    kw_STANDARD_1: $ => /[sS][tT][aA][nN][dD][aA][rR][dD]-1/,
    kw_STANDARD_2: $ => /[sS][tT][aA][nN][dD][aA][rR][dD]-2/,
    kw_START: $ => /[sS][tT][aA][rR][tT]/,
    kw_STATUS: $ => /[sS][tT][aA][tT][uU][sS]/,
    kw_STOP: $ => /[sS][tT][oO][pP]/,
    kw_STRING: $ => /[sS][tT][rR][iI][nN][gG]/,
    kw_SUBSTITUTE_FUNC: $ => /[sS][uU][bB][sS][tT][iI][tT][uU][tT][eE]-[fF][uU][nN][cC]/,
    kw_SUBSTITUTE_CASE_FUNC: $ => /[sS][uU][bB][sS][tT][iI][tT][uU][tT][eE]-[cC][aA][sS][eE]-[fF][uU][nN][cC]/,
    kw_SUBTRACT: $ => /[sS][uU][bB][tT][rR][aA][cC][tT]/,
    kw_SUM: $ => /[sS][uU][mM]/,
    kw_SUPPRESS: $ => /[sS][uU][pP][pP][rR][eE][sS][sS]/,
    kw_SYMBOLIC: $ => /[sS][yY][mM][bB][oO][lL][iI][cC]/,
    kw_SYNC: $ => /[sS][yY][nN][cC]/,
    kw_SYNCHRONIZED: $ => /[sS][yY][nN][cC][hH][rR][oO][nN][iI][zZ][eE][dD]/,
    kw_TALLYING: $ => /[tT][aA][lL][lL][yY][iI][nN][gG]/,
    kw_TAPE: $ => /[tT][aA][pP][eE]/,
    kw_TERMINATE: $ => /[tT][eE][rR][mM][iI][nN][aA][tT][eE]/,
    kw_TEST: $ => /[tT][eE][sS][tT]/,
    kw_THAN: $ => /[tT][hH][aA][nN]/,
    kw_THEN: $ => /[tT][hH][eE][nN]/,
    _THRU: $ => /([tT][hH][rR][uU])|[tT][hH][rR][oO][uU][gG][hH]/,
    kw_TIME: $ => /[tT][iI][mM][eE]/,
    kw_TIMES: $ => /[tT][iI][mM][eE][sS]/,
    kw_TO: $ => /[tT][oO]/,
    kw_FALSE: $ => /[fF][aA][lL][sS][eE]/,
    kw_FILE: $ => /[fF][iI][lL][eE]/,
    kw_INITIAL: $ => /[iI][nN][iI][tT][iI][aA][lL]/,
    _TOK_NULL: $ => choice('null', 'Null', 'NULL'),
    kw_TRUE: $ => /[tT][rR][uU][eE]/,
    kw_TOP: $ => /[tT][oO][pP]/,
    kw_TRACKS: $ => /[tT][rR][aA][cC][kK][sS]/,
    kw_TRAILING: $ => /[tT][rR][aA][iI][lL][iI][nN][gG]/,
    kw_TRANSFORM: $ => /[tT][rR][aA][nN][sS][fF][oO][rR][mM]/,
    kw_TRIM_FUNCTION: $ => /[tT][rR][iI][mM]-[fF][uU][nN][cC][tT][iI][oO][nN]/,
    kw_TYPE: $ => /[tT][yY][pP][eE]/,
    kw_UNDERLINE: $ => /[uU][nN][dD][eE][rR][lL][iI][nN][eE]/,
    kw_UNIT: $ => /[uU][nN][iI][tT]/,
    kw_UNLOCK: $ => /[uU][nN][lL][oO][cC][kK]/,
    kw_UNSIGNED: $ => /[uU][nN][sS][iI][gG][nN][eE][dD]/,
    kw_UNSIGNED_INT: $ => /[uU][nN][sS][iI][gG][nN][eE][dD]-[iI][nN][tT]/,
    kw_UNSIGNED_LONG: $ => /[uU][nN][sS][iI][gG][nN][eE][dD]-[lL][oO][nN][gG]/,
    kw_UNSIGNED_SHORT: $ => /[uU][nN][sS][iI][gG][nN][eE][dD]-[sS][hH][oO][rR][tT]/,
    kw_UNSTRING: $ => /[uU][nN][sS][tT][rR][iI][nN][gG]/,
    kw_UNTIL: $ => /[uU][nN][tT][iI][lL]/,
    kw_UP: $ => /[uU][pP]/,
    kw_UPDATE: $ => /[uU][pP][dD][aA][tT][eE]/,
    kw_UPON: $ => /[uU][pP][oO][nN]/,
    kw_UPON_ARGUMENT_NUMBER: $ => /[uU][pP][oO][nN]-[aA][rR][gG][uU][mM][eE][nN][tT]-[nN][uU][mM][bB][eE][rR]/,
    kw_UPON_COMMAND_LINE: $ => /[uU][pP][oO][nN]-[cC][oO][mM][mM][aA][nN][dD]-[lL][iI][nN][eE]/,
    kw_UPON_ENVIRONMENT_NAME: $ => /[uU][pP][oO][nN]-[eE][nN][vV][iI][rR][oO][nN][mM][eE][nN][tT]-[nN][aA][mM][eE]/,
    kw_UPON_ENVIRONMENT_VALUE: $ => /[uU][pP][oO][nN]-[eE][nN][vV][iI][rR][oO][nN][mM][eE][nN][tT]-[vV][aA][lL][uU][eE]/,
    kw_UPPER_CASE_FUNC: $ => /[uU][pP][pP][eE][rR]-[cC][aA][sS][eE]-[fF][uU][nN][cC]/,
    kw_USAGE: $ => /[uU][sS][aA][gG][eE]/,
    kw_USE: $ => /[uU][sS][eE]/,
    kw_USING: $ => /[uU][sS][iI][nN][gG]/,
    kw_VALUE: $ => /[vV][aA][lL][uU][eE]/,
    kw_VALUES: $ => /[vV][aA][lL][uU][eE][sS]/,
    kw_VARYING: $ => /[vV][aA][rR][yY][iI][nN][gG]/,
    kw_WAIT: $ => /[wW][aA][iI][tT]/,
    kw_WHEN: $ => /[wW][hH][eE][nN]/,
    kw_WHEN_COMPILED_FUNC: $ => /[wW][hH][eE][nN]-[cC][oO][mM][pP][iI][lL][eE][dD]-[fF][uU][nN][cC]/,
    kw_WHEN_OTHER: $ => /[wW][hH][eE][nN][ \t\n]+[oO][tT][hH][eE][rR]/,
    kw_WITH: $ => /[wW][iI][tT][hH]/,
    _WORD: $ => /([0-9][a-zA-Z0-9-]*[a-zA-Z][a-zA-Z0-9-]*)|([a-zA-Z][a-zA-Z0-9-]*)/,
    kw_WORDS: $ => /[wW][oO][rR][dD][sS]/,
    kw_WORKING_STORAGE: $ => /[wW][oO][rR][kK][iI][nN][gG]-[sS][tT][oO][rR][aA][gG][eE]/,
    kw_YYYYDDD: $ => /[yY][yY][yY][yY][dD][dD][dD]/,
    kw_YYYYMMDD: $ => /[yY][yY][yY][yY][mM][mM][dD][dD]/,
    _ZERO: $ => choice('zero', 'ZERO', 'Zero'),
    _ZEROS: $ => choice('zeros', 'ZEROS', 'Zeros', 'zeroes', 'ZEROES', 'Zeroes'),


    //ACCEPT: $ => $.kw_ACCEPT,
    //ACCESS: $ => $.kw_ACCESS,
    //ADD: $ => $.kw_ADD,
    //ADDRESS: $ => $.kw_ADDRESS,
    ADVANCING: $ => $.kw_ADVANCING,
    AFTER: $ => $.kw_AFTER,
    ALL: $ => $.kw_ALL,
    //ALLOCATE: $ => $.kw_ALLOCATE,
    //ALPHABET: $ => $.kw_ALPHABET,
    ALPHABETIC: $ => $.kw_ALPHABETIC,
    ALPHABETIC_LOWER: $ => $.kw_ALPHABETIC_LOWER,
    ALPHABETIC_UPPER: $ => $.kw_ALPHABETIC_UPPER,
    ALPHANUMERIC: $ => $.kw_ALPHANUMERIC,
    ALPHANUMERIC_EDITED: $ => $.kw_ALPHANUMERIC_EDITED,
    ALSO: $ => $.kw_ALSO,
    //ALTER: $ => $.kw_ALTER,
    //ALTERNATE: $ => $.kw_ALTERNATE,
    AND: $ => $.kw_AND,
    ANY: $ => $.kw_ANY,
    //APPLY: $ => $.kw_APPLY,
    //ARE: $ => $.kw_ARE,
    //AREA: $ => $.kw_AREA,
    ARGUMENT_NUMBER: $ => $.kw_ARGUMENT_NUMBER,
    ARGUMENT_VALUE: $ => $.kw_ARGUMENT_VALUE,
    //AS: $ => $.kw_AS,
    ASCENDING: $ => $.kw_ASCENDING,
    //ASSIGN: $ => $.kw_ASSIGN,
    //AT: $ => $.kw_AT,
    AUTO: $ => $.kw_AUTO,
    AUTOMATIC: $ => $.kw_AUTOMATIC,
    BACKGROUND_COLOR: $ => $.kw_BACKGROUND_COLOR,
    //BASED: $ => $.kw_BASED,
    BEFORE: $ => $.kw_BEFORE,
    BELL: $ => $.kw_BELL,
    BINARY: $ => $.kw_BINARY,
    BINARY_C_LONG: $ => $.kw_BINARY_C_LONG,
    BINARY_CHAR: $ => $.kw_BINARY_CHAR,
    BINARY_DOUBLE: $ => $.kw_BINARY_DOUBLE,
    BINARY_LONG: $ => $.kw_BINARY_LONG,
    BINARY_SHORT: $ => $.kw_BINARY_SHORT,
    //BLANK: $ => $.kw_BLANK,
    BLANK_LINE: $ => $.kw_BLANK_LINE,
    BLANK_SCREEN: $ => $.kw_BLANK_SCREEN,
    BLINK: $ => $.kw_BLINK,
    //BLOCK: $ => $.kw_BLOCK,
    //BOTTOM: $ => $.kw_BOTTOM,
    BY: $ => $.kw_BY,
    //BYTE_LENGTH: $ => $.kw_BYTE_LENGTH,
    //CALL: $ => $.kw_CALL,
    //CANCEL: $ => $.kw_CANCEL,
    //CH: $ => $.kw_CH,
    CHAINING: $ => $.kw_CHAINING,
    //CHARACTER: $ => $.kw_CHARACTER,
    CHARACTERS: $ => $.kw_CHARACTERS,
    //CLASS: $ => $.kw_CLASS,
    CLASS_NAME: $ => $.kw_CLASS_NAME,
    //CLOSE: $ => $.kw_CLOSE,
    //CLOSE_NOFEED: $ => $.kw_CLOSE_NOFEED,
    //CODE: $ => $.kw_CODE,
    //CODE_SET: $ => $.kw_CODE_SET,
    //COLLATING: $ => $.kw_COLLATING,
    //COL: $ => $.kw_COL,
    //COLS: $ => $.kw_COLS,
    //COLUMN: $ => $.kw_COLUMN,
    COLUMNS: $ => $.kw_COLUMNS,
    //COMMA: $ => $.kw_COMMA,
    COMMAND_LINE: $ => $.kw_COMMAND_LINE,
    //COMMA_DELIM: $ => $._COMMA_DELIM,
    //COMMIT: $ => $.kw_COMMIT,
    COMMITMENT_CONTROL: $ => $.kw_COMMITMENT_CONTROL,
    //COMMON: $ => $.kw_COMMON,
    COMP: $ => $.kw_COMP,
    //COMPUTE: $ => $.kw_COMPUTE,
    COMP_1: $ => $.kw_COMP_1,
    COMP_2: $ => $.kw_COMP_2,
    COMP_3: $ => $.kw_COMP_3,
    COMP_4: $ => $.kw_COMP_4,
    COMP_5: $ => $.kw_COMP_5,
    COMP_X: $ => $.kw_COMP_X,
    CONCATENATE_FUNC: $ => $.kw_CONCATENATE_FUNC,
    //CONFIGURATION: $ => $.kw_CONFIGURATION,
    //CONSTANT: $ => $.kw_CONSTANT,
    //CONTAINS: $ => $.kw_CONTAINS,
    //CONTENT: $ => $.kw_CONTENT,
    //CONTINUE: $ => $.kw_CONTINUE,
    //CONTROL: $ => $.kw_CONTROL,
    //CONTROLS: $ => $.kw_CONTROLS,
    //CONTROL_FOOTING: $ => $.kw_CONTROL_FOOTING,
    //CONTROL_HEADING: $ => $.kw_CONTROL_HEADING,
    //CONVERTING: $ => $.kw_CONVERTING,
    //CORE_INDEX: $ => $.kw_CORE_INDEX,
    CORRESPONDING: $ => $.kw_CORRESPONDING,
    //COUNT: $ => $.kw_COUNT,
    CRT: $ => $.kw_CRT,
    //CURRENCY: $ => $.kw_CURRENCY,
    CURRENT_DATE_FUNC: $ => $.kw_CURRENT_DATE_FUNC,
    //CURSOR: $ => $.kw_CURSOR,
    CYCLE: $ => $.kw_CYCLE,
    //CYL_OVERFLOW: $ => $.kw_CYL_OVERFLOW,
    //DATA: $ => $.kw_DATA,
    DATE: $ => $.kw_DATE,
    DAY: $ => $.kw_DAY,
    DAY_OF_WEEK: $ => $.kw_DAY_OF_WEEK,
    //DE: $ => $.kw_DE,
    //DEBUGGING: $ => $.kw_DEBUGGING,
    //DECIMAL_POINT: $ => $.kw_DECIMAL_POINT,
    //DECLARATIVES: $ => $.kw_DECLARATIVES,
    DEFAULT: $ => $.kw_DEFAULT,
    //DELETE: $ => $.kw_DELETE,
    DELIMITED: $ => $.kw_DELIMITED,
    //DELIMITER: $ => $.kw_DELIMITER,
    //DEPENDING: $ => $.kw_DEPENDING,
    DESCENDING: $ => $.kw_DESCENDING,
    //DETAIL: $ => $.kw_DETAIL,
    DISK: $ => $.kw_DISK,
    DISPLAY: $ => $.kw_DISPLAY,
    //DIVIDE: $ => $.kw_DIVIDE,
    //DIVISION: $ => $.kw_DIVISION,
    DOWN: $ => $.kw_DOWN,
    DUPLICATES: $ => $.kw_DUPLICATES,
    DYNAMIC: $ => $.kw_DYNAMIC,
    EBCDIC: $ => $.kw_EBCDIC,
    //ELSE: $ => $.kw_ELSE,
    //END: $ => $.kw_END,
    END_ACCEPT: $ => $.kw_END_ACCEPT,
    END_ADD: $ => $.kw_END_ADD,
    END_CALL: $ => $.kw_END_CALL,
    END_COMPUTE: $ => $.kw_END_COMPUTE,
    END_DELETE: $ => $.kw_END_DELETE,
    END_DISPLAY: $ => $.kw_END_DISPLAY,
    END_DIVIDE: $ => $.kw_END_DIVIDE,
    END_EVALUATE: $ => $.kw_END_EVALUATE,
    END_FUNCTION: $ => $.kw_END_FUNCTION,
    END_IF: $ => $.kw_END_IF,
    END_MULTIPLY: $ => $.kw_END_MULTIPLY,
    //END_OF_PAGE: $ => $.kw_END_OF_PAGE,
    END_PERFORM: $ => $.kw_END_PERFORM,
    //END_PROGRAM: $ => $.kw_END_PROGRAM,
    END_READ: $ => $.kw_END_READ,
    END_RETURN: $ => $.kw_END_RETURN,
    END_REWRITE: $ => $.kw_END_REWRITE,
    END_SEARCH: $ => $.kw_END_SEARCH,
    END_START: $ => $.kw_END_START,
    END_STRING: $ => $.kw_END_STRING,
    END_SUBTRACT: $ => $.kw_END_SUBTRACT,
    END_UNSTRING: $ => $.kw_END_UNSTRING,
    END_WRITE: $ => $.kw_END_WRITE,
    //ENTRY: $ => $.kw_ENTRY,
    ENVIRONMENT: $ => $.kw_ENVIRONMENT,
    //ENVIRONMENT_NAME: $ => $.kw_ENVIRONMENT_NAME,
    ENVIRONMENT_VALUE: $ => $.kw_ENVIRONMENT_VALUE,
    EOL: $ => $.kw_EOL,
    //EOP: $ => $._EOP,
    EOS: $ => $.kw_EOS,
    //EQUAL: $ => $.kw_EQUAL,
    //EQUALS: $ => $.kw_EQUALS,
    ERASE: $ => $.kw_ERASE,
    //ERROR: $ => $.kw_ERROR,
    ESCAPE: $ => $.kw_ESCAPE,
    //EVALUATE: $ => $.kw_EVALUATE,
    //EVENT_STATUS: $ => $.kw_EVENT_STATUS,
    EXCEPTION: $ => $.kw_EXCEPTION,
    EXCLUSIVE: $ => $.kw_EXCLUSIVE,
    //EXIT: $ => $.kw_EXIT,
    EXTEND: $ => $.kw_EXTEND,
    EXTERNAL: $ => $.kw_EXTERNAL,
    FD: $ => $.kw_FD,
    //FILE_CONTROL: $ => $.kw_FILE_CONTROL,
    FILE_ID: $ => $.kw_FILE_ID,
    FILLER: $ => $.kw_FILLER,
    //FINAL: $ => $.kw_FINAL,
    FIRST: $ => $.kw_FIRST,
    //FOOTING: $ => $.kw_FOOTING,
    //FOR: $ => $.kw_FOR,
    FOREGROUND_COLOR: $ => $.kw_FOREGROUND_COLOR,
    FOREVER: $ => $.kw_FOREVER,
    //FORMS_OVERLAY: $ => $.kw_FORMS_OVERLAY,
    //FREE: $ => $.kw_FREE,
    //FROM: $ => $.kw_FROM,
    FULL: $ => $.kw_FULL,
    //FUNCTION: $ => $.kw_FUNCTION,
    //FUNCTION_ID: $ => $.kw_FUNCTION_ID,
    FUNCTION_NAME: $ => $.kw_FUNCTION_NAME,
    //GE: $ => $.kw_GE,
    //GENERATE: $ => $.kw_GENERATE,
    //GIVING: $ => $.kw_GIVING,
    GLOBAL: $ => $.kw_GLOBAL,
    //GO: $ => $.kw_GO,
    //GOBACK: $ => $.kw_GOBACK,
    //GREATER: $ => $.kw_GREATER,
    //GROUP: $ => $.kw_GROUP,
    //HEADING: $ => $.kw_HEADING,
    HIGHLIGHT: $ => $.kw_HIGHLIGHT,
    HIGH_VALUE: $ => $._HIGH_VALUE,
    //IDENTIFICATION: $ => $.kw_IDENTIFICATION,
    //IF: $ => $.kw_IF,
    IGNORE: $ => $.kw_IGNORE,
    //IGNORING: $ => $.kw_IGNORING,
    //IN: $ => $.kw_IN,
    INDEX: $ => $.kw_INDEX,
    INDEXED: $ => $.kw_INDEXED,
    //INDICATE: $ => $.kw_INDICATE,
    //INITIALIZE: $ => $.kw_INITIALIZE,
    INITIALIZED: $ => $.kw_INITIALIZED,
    //INITIATE: $ => $.kw_INITIATE,
    INPUT: $ => $.kw_INPUT,
    //INPUT_OUTPUT: $ => $.kw_INPUT_OUTPUT,
    //INSPECT: $ => $.kw_INSPECT,
    //INTO: $ => $.kw_INTO,
    //INTRINSIC: $ => $.kw_INTRINSIC,
    //INVALID: $ => $.kw_INVALID,
    //INVALID_KEY: $ => $.kw_INVALID_KEY,
    //IS: $ => $.kw_IS,
    I_O: $ => $.kw_I_O,
    //I_O_CONTROL: $ => $.kw_I_O_CONTROL,
    //JUSTIFIED: $ => $.kw_JUSTIFIED,
    KEY: $ => $.kw_KEY,
    //LABEL: $ => $.kw_LABEL,
    //LAST: $ => $.kw_LAST,
    //LAST_DETAIL: $ => $.kw_LAST_DETAIL,
    //LE: $ => $.kw_LE,
    LEADING: $ => $.kw_LEADING,
    LEFT: $ => $.kw_LEFT,
    LENGTH: $ => $.kw_LENGTH,
    //LESS: $ => $.kw_LESS,
    //LEVEL_NUMBER_WORD: $ => $.kw_LEVEL_NUMBER_WORD,
    //LEVEL88_NUMBER_WORD: $ => $.kw_LEVEL88_NUMBER_WORD,
    //LIMIT: $ => $.kw_LIMIT,
    //LIMITS: $ => $.kw_LIMITS,
    //LINAGE: $ => $.kw_LINAGE,
    //LINAGE_COUNTER: $ => $.kw_LINAGE_COUNTER,
    LINE: $ => $.kw_LINE,
    LINES: $ => $.kw_LINES,
    //LINKAGE: $ => $.kw_LINKAGE,
    LITERAL: $ => $._LITERAL,
    //LOCALE: $ => $.kw_LOCALE,
    LOCALE_DT_FUNC: $ => $.kw_LOCALE_DT_FUNC,
    //LOCAL_STORAGE: $ => $.kw_LOCAL_STORAGE,
    LOCK: $ => $.kw_LOCK,
    LOWER_CASE_FUNC: $ => $.kw_LOWER_CASE_FUNC,
    LOWLIGHT: $ => $.kw_LOWLIGHT,
    LOW_VALUE: $ => $._LOW_VALUE,
    MANUAL: $ => $.kw_MANUAL,
    //MEMORY: $ => $.kw_MEMORY,
    //MERGE: $ => $.kw_MERGE,
    //MINUS: $ => $.kw_MINUS,
    MNEMONIC_NAME: $ => $.kw_MNEMONIC_NAME,
    //MODE: $ => $.kw_MODE,
    //MOVE: $ => $.kw_MOVE,
    MULTIPLE: $ => $.kw_MULTIPLE,
    //MULTIPLY: $ => $.kw_MULTIPLY,
    NATIONAL: $ => $.kw_NATIONAL,
    NATIONAL_EDITED: $ => $.kw_NATIONAL_EDITED,
    NATIVE: $ => $.kw_NATIVE,
    ////NE: $ => $._NE,
    NEGATIVE: $ => $.kw_NEGATIVE,
    NEXT: $ => $.kw_NEXT,
    //NEXT_SENTENCE: $ => $.kw_NEXT_SENTENCE,
    NO: $ => $.kw_NO,
    //NOMINAL: $ => $.kw_NOMINAL,
    NOT: $ => $.kw_NOT,
    //NOT_END: $ => $.kw_NOT_END,
    //NOT_EOP: $ => $.kw_NOT_EOP,
    NOT_EXCEPTION: $ => $.kw_NOT_EXCEPTION,
    //NOT_INVALID_KEY: $ => $.kw_NOT_INVALID_KEY,
    //NOT_OVERFLOW: $ => $.kw_NOT_OVERFLOW,
    //NOT_SIZE_ERROR: $ => $.kw_NOT_SIZE_ERROR,
    //NO_ADVANCING: $ => $._NO_ADVANCING,
    //NUMBER: $ => $.kw_NUMBER,
    //NUMBERS: $ => $.kw_NUMBERS,
    NUMERIC: $ => $.kw_NUMERIC,
    NUMERIC_EDITED: $ => $.kw_NUMERIC_EDITED,
    NUMVALC_FUNC: $ => $.kw_NUMVALC_FUNC,
    //OBJECT_COMPUTER: $ => $.kw_OBJECT_COMPUTER,
    //OCCURS: $ => $.kw_OCCURS,
    //OF: $ => $.kw_OF,
    OFF: $ => $.kw_OFF,
    OMITTED: $ => $.kw_OMITTED,
    ON: $ => $.kw_ON,
    ONLY: $ => $.kw_ONLY,
    //OPEN: $ => $.kw_OPEN,
    OPTIONAL: $ => $.kw_OPTIONAL,
    OR: $ => $.kw_OR,
    //ORDER: $ => $.kw_ORDER,
    //ORGANIZATION: $ => $.kw_ORGANIZATION,
    //OTHER: $ => $.kw_OTHER,
    OUTPUT: $ => $.kw_OUTPUT,
    //OVERFLOW: $ => $.kw_OVERFLOW,
    OVERLINE: $ => $.kw_OVERLINE,
    PACKED_DECIMAL: $ => $.kw_PACKED_DECIMAL,
    //PADDING: $ => $.kw_PADDING,
    PAGE: $ => $.kw_PAGE,
    //PAGE_FOOTING: $ => $.kw_PAGE_FOOTING,
    //PAGE_HEADING: $ => $.kw_PAGE_HEADING,
    PARAGRAPH: $ => $.kw_PARAGRAPH,
    PERFORM: $ => $.kw_PERFORM,
    //PIC: $ => $.kw_PIC,
    //PICTURE: $ => $.kw_PICTURE,
    //PLUS: $ => $.kw_PLUS,
    POINTER: $ => $.kw_POINTER,
    POSITION: $ => $.kw_POSITION,
    POSITIVE: $ => $.kw_POSITIVE,
    //PRESENT: $ => $.kw_PRESENT,
    PREVIOUS: $ => $.kw_PREVIOUS,
    PRINTER: $ => $.kw_PRINTER,
    //PRINTING: $ => $.kw_PRINTING,
    PROCEDURE: $ => $.kw_PROCEDURE,
    //PROCEDURES: $ => $.kw_PROCEDURES,
    PROCEED: $ => $.kw_PROCEED,
    PROGRAM: $ => $.kw_PROGRAM,
    //PROGRAM_ID: $ => $.kw_PROGRAM_ID,
    //PROGRAM_NAME: $ => $.kw_PROGRAM_NAME,
    PROGRAM_POINTER: $ => $.kw_PROGRAM_POINTER,
    PROMPT: $ => $.kw_PROMPT,
    QUOTE: $ => $._QUOTE,
    RANDOM: $ => $.kw_RANDOM,
    //RD: $ => $.kw_RD,
    READ: $ => $.kw_READ,
    RECORD: $ => $.kw_RECORD,
    //RECORDING: $ => $.kw_RECORDING,
    //RECORDS: $ => $.kw_RECORDS,
    //RECURSIVE: $ => $.kw_RECURSIVE,
    //REDEFINES: $ => $.kw_REDEFINES,
    REEL: $ => $.kw_REEL,
    REFERENCE: $ => $.kw_REFERENCE,
    RELATIVE: $ => $.kw_RELATIVE,
    //RELEASE: $ => $.kw_RELEASE,
    //REMAINDER: $ => $.kw_REMAINDER,
    REMOVAL: $ => $.kw_REMOVAL,
    //RENAMES: $ => $.kw_RENAMES,
    //REPLACING: $ => $.kw_REPLACING,
    //REPORT: $ => $.kw_REPORT,
    //REPORTING: $ => $.kw_REPORTING,
    //REPORTS: $ => $.kw_REPORTS,
    //REPORT_FOOTING: $ => $.kw_REPORT_FOOTING,
    //REPORT_HEADING: $ => $.kw_REPORT_HEADING,
    //REPOSITORY: $ => $.kw_REPOSITORY,
    REQUIRED: $ => $.kw_REQUIRED,
    //RESERVE: $ => $.kw_RESERVE,
    //RETURN: $ => $.kw_RETURN,
    //RETURNING: $ => $.kw_RETURNING,
    REVERSE_FUNC: $ => $.kw_REVERSE_FUNC,
    REVERSE_VIDEO: $ => $.kw_REVERSE_VIDEO,
    REWIND: $ => $.kw_REWIND,
    //REWRITE: $ => $.kw_REWRITE,
    RIGHT: $ => $.kw_RIGHT,
    //ROLLBACK: $ => $.kw_ROLLBACK,
    ROUNDED: $ => $.kw_ROUNDED,
    //RUN: $ => $.kw_RUN,
    //SAME: $ => $.kw_SAME,
    //SCREEN: $ => $.kw_SCREEN,
    //SCREEN_CONTROL: $ => $.kw_SCREEN_CONTROL,
    SCROLL: $ => $.kw_SCROLL,
    SD: $ => $.kw_SD,
    //SEARCH: $ => $.kw_SEARCH,
    SECTION: $ => $.kw_SECTION,
    //SECURE: $ => $.kw_SECURE,
    //SEGMENT_LIMIT: $ => $.kw_SEGMENT_LIMIT,
    //SELECT: $ => $.kw_SELECT,
    //SEMI_COLON: $ => $._SEMI_COLON,
    //SENTENCE: $ => $.kw_SENTENCE,
    SEPARATE: $ => $.kw_SEPARATE,
    //SEQUENCE: $ => $.kw_SEQUENCE,
    SEQUENTIAL: $ => $.kw_SEQUENTIAL,
    //SET: $ => $.kw_SET,
    //SHARING: $ => $.kw_SHARING,
    //SIGN: $ => $.kw_SIGN,
    SIGNED: $ => $.kw_SIGNED,
    SIGNED_INT: $ => $.kw_SIGNED_INT,
    SIGNED_LONG: $ => $.kw_SIGNED_LONG,
    SIGNED_SHORT: $ => $.kw_SIGNED_SHORT,
    SIZE: $ => $.kw_SIZE,
    //SIZE_ERROR: $ => $.kw_SIZE_ERROR,
    SORT: $ => $.kw_SORT,
    SORT_MERGE: $ => $.kw_SORT_MERGE,
    SOURCE: $ => $.kw_SOURCE,
    //SOURCE_COMPUTER: $ => $.kw_SOURCE_COMPUTER,
    SPACE: $ => $._SPACE,
    //SPECIAL_NAMES: $ => $.kw_SPECIAL_NAMES,
    STANDARD: $ => $.kw_STANDARD,
    STANDARD_1: $ => $.kw_STANDARD_1,
    STANDARD_2: $ => $.kw_STANDARD_2,
    //START: $ => $.kw_START,
    //STATUS: $ => $.kw_STATUS,
    //STOP: $ => $.kw_STOP,
    //STRING: $ => $.kw_STRING,
    SUBSTITUTE_FUNC: $ => $.kw_SUBSTITUTE_FUNC,
    SUBSTITUTE_CASE_FUNC: $ => $.kw_SUBSTITUTE_CASE_FUNC,
    //SUBTRACT: $ => $.kw_SUBTRACT,
    //SUM: $ => $.kw_SUM,
    SUPPRESS: $ => $.kw_SUPPRESS,
    //SYMBOLIC: $ => $.kw_SYMBOLIC,
    //SYNCHRONIZED: $ => $.kw_SYNCHRONIZED,
    //TALLYING: $ => $.kw_TALLYING,
    //TAPE: $ => $.kw_TAPE,
    //TERMINATE: $ => $.kw_TERMINATE,
    //TEST: $ => $.kw_TEST,
    //THAN: $ => $.kw_THAN,
    //THEN: $ => $.kw_THEN,
    THRU: $ => $._THRU,
    TIME: $ => $.kw_TIME,
    //TIMES: $ => $.kw_TIMES,
    TO: $ => $.kw_TO,
    FALSE: $ => $.kw_FALSE,
    FILE: $ => $.kw_FILE,
    INITIAL: $ => $.kw_INITIAL,
    TOK_NULL: $ => $._TOK_NULL,
    TRUE: $ => $.kw_TRUE,
    //TOP: $ => $.kw_TOP,
    //TRACKS: $ => $.kw_TRACKS,
    TRAILING: $ => $.kw_TRAILING,
    //TRANSFORM: $ => $.kw_TRANSFORM,
    TRIM_FUNCTION: $ => $.kw_TRIM_FUNCTION,
    //TYPE: $ => $.kw_TYPE,
    UNDERLINE: $ => $.kw_UNDERLINE,
    UNIT: $ => $.kw_UNIT,
    //UNLOCK: $ => $.kw_UNLOCK,
    UNSIGNED: $ => $.kw_UNSIGNED,
    UNSIGNED_INT: $ => $.kw_UNSIGNED_INT,
    UNSIGNED_LONG: $ => $.kw_UNSIGNED_LONG,
    UNSIGNED_SHORT: $ => $.kw_UNSIGNED_SHORT,
    UNSTRING: $ => $.kw_UNSTRING,
    //UNTIL: $ => $.kw_UNTIL,
    UP: $ => $.kw_UP,
    UPDATE: $ => $.kw_UPDATE,
    UPON: $ => $.kw_UPON,
    //UPON_ARGUMENT_NUMBER: $ => $.kw_UPON_ARGUMENT_NUMBER,
    //UPON_COMMAND_LINE: $ => $.kw_UPON_COMMAND_LINE,
    //UPON_ENVIRONMENT_NAME: $ => $.kw_UPON_ENVIRONMENT_NAME,
    //UPON_ENVIRONMENT_VALUE: $ => $.kw_UPON_ENVIRONMENT_VALUE,
    UPPER_CASE_FUNC: $ => $.kw_UPPER_CASE_FUNC,
    //USAGE: $ => $.kw_USAGE,
    //USE: $ => $.kw_USE,
    USING: $ => $.kw_USING,
    VALUE: $ => $.kw_VALUE,
    VARYING: $ => $.kw_VARYING,
    WAIT: $ => $.kw_WAIT,
    //WHEN: $ => $.kw_WHEN,
    WHEN_COMPILED_FUNC: $ => $.kw_WHEN_COMPILED_FUNC,
    //WHEN_OTHER: $ => $.kw_WHEN_OTHER,
    //WITH: $ => $.kw_WITH,
    WORD: $ => $._WORD,
    WORDS: $ => $.kw_WORDS,
    //WORKING_STORAGE: $ => $.kw_WORKING_STORAGE,
    //WRITE: $ => $.kw_WRITE,
    YYYYDDD: $ => $.kw_YYYYDDD,
    YYYYMMDD: $ => $.kw_YYYYMMDD,
    ZERO: $ => $._ZERO,
    ZEROS: $ => $._ZEROS,

    kw_DATE_WRITTEN: $ => /[dD][aA][tT][eE]-[wW][rR][iI][tT][tT][eE][nN]/,
    kw_DATE_COMPILED: $ => /[dD][aA][tT][eE]-[cC][oO][mM][pP][iI][lL][eE][dD]/,
    kw_SECURITY: $ => /[sS][eE][cC][uU][rR][iI][tT][yY]/,
    kw_INSTALLATION: $ => /[iI][nN][sS][tT][aA][lL][lL][aA][tT][iI][oO][nN]/,
    kw_AUTHOR: $ => /[aA][uU][tT][hH][oO][rR]/,

    COMPUTATIONAL: $ => $.kw_COMPUTATIONAL,
    kw_COMPUTATIONAL: $ => /[cC][oO][mM][pP][uU][tT][aA][tT][iI][oO][nN][aA][lL]/,
    _NOT_EQUAL: $ => /(!=)|([nN][oO][tT][ \t]+(([eE][qQ][uU][aA][lL])|=))/,
    _NOT_LESS: $ => /([nN][oO][tT][ \t]+(<|[lL][eE][sS][sS]))/,
    _NOT_GREATER: $ => /([nN][oO][tT][ \t]+(>|[gG][rR][eE][aA][tT][eE][rR]))/,

    NOT_OMITTED: $ => /[nN][oO][tT][ \t]+[oO][mM][iI][tT][tT][eE][dD]/,
    NOT_NUMERIC: $ => /[nN][oO][tT][ \t]+[nN][uU][mM][eE][rR][iI][cC]/,
    NOT_ALPHABETIC: $ => /[nN][oO][tT][ \t]+[aA][lL][pP][hH][aA][bB][eE][tT][iI][cC]/,
    NOT_ALPHABETIC_LOWER: $ => /[nN][oO][tT][ \t]+[aA][lL][pP][hH][aA][bB][eE][tT][iI][cC]-[lL][oO][wW][eE][rR]/,
    NOT_ALPHABETIC_UPPER: $ => /[nN][oO][tT][ \t]+[aA][lL][pP][hH][aA][bB][eE][tT][iI][cC]-[uU][pP][pP][eE][rR]/,
    NOT_CLASS_NAME: $ => /[nN][oO][tT][ \t]+[cC][lL][aA][sS][sS]-[nN][aA][mM][eE]/,
    NOT_POSITIVE: $ => /[nN][oO][tT][ \t]+[pP][oO][sS][iI][tT][iI][vV][eE]/,
    NOT_NEGATIVE: $ => /[nN][oO][tT][ \t]+[nN][eE][gG][aA][tT][iI][vV][eE]/,
    NOT_ZERO: $ => /[nN][oO][tT][ \t]+[zZ][eE][rR][oO]/,
    AND_LT: $ => /[aA][nN][dD][ \t]+(<|[lL][eE][sS][sS][ \t]+[tT][hH][aA][nN])/,
    AND_LE: $ => /[aA][nN][dD][ \t]+(<=|[nN][oO][tT][ \t]+(>|[gG][rR][eE][aA][tT][eE][rR][ \t]+[tT][hH][aA][nN]))/,
    AND_GT: $ => /[aA][nN][dD][ \t]+(>|[gG][rR][eE][aA][tT][eE][rR][ \t]+[tT][hH][aA][nN])/,
    AND_GE: $ => /[aA][nN][dD][ \t]+(>=|[nN][oO][tT][ \t]+(<|[lL][eE][sS][sS][ \t]+[tT][hH][aA][nN]))/,
    AND_EQ: $ => /[aA][nN][dD][ \t]+(=|[eE][qQ][uU][aA][lL]([ \t]+[tT][oO])?)/,
    AND_NE: $ => /[aA][nN][dD][ \t]+(!=|[nN][oO][tT][ \t]+[eE][qQ][uU][aA][lL]([ \t]+[tT][oO])?)/,
    OR_LT: $ => /[oO][rR][ \t]+(<|[lL][eE][sS][sS][ \t]+[tT][hH][aA][nN])/,
    OR_LE: $ => /[oO][rR][ \t]+(<=|[nN][oO][tT][ \t]+(>|[gG][rR][eE][aA][tT][eE][rR][ \t]+[tT][hH][aA][nN]))/,
    OR_GT: $ => /[oO][rR][ \t]+(>|[gG][rR][eE][aA][tT][eE][rR][ \t]+[tT][hH][aA][nN])/,
    OR_GE: $ => /[oO][rR][ \t]+(>=|[nN][oO][tT][ \t]+(<|[lL][eE][sS][sS][ \t]+[tT][hH][aA][nN]))/,
    OR_EQ: $ => /[oO][rR][ \t]+(=|[eE][qQ][uU][aA][lL]([ \t]+[tT][oO])?)/,
    OR_NE: $ => /[oO][rR][ \t]+(!=|[nN][oO][tT][ \t]+[eE][qQ][uU][aA][lL]([ \t]+[tT][oO])?)/,
  }
});
