/* global describe it */

import {Character} from "../../saltgui/static/scripts/Character.js";
import {ParseCommandLine} from "../../saltgui/static/scripts/ParseCommandLine.js";
import {assert} from "chai";

Character.init();

describe("Unittests for ParseCommandLine.js", () => {

  describe("getCommandFromCommandLine", () => {
    it("test extract command from simple command line", () => {
      const result = ParseCommandLine.getCommandFromCommandLine("test");
      assert.isTrue(result.startsWith("test"));
    });

    it("test extract command from command line with parameters", () => {
      const result = ParseCommandLine.getCommandFromCommandLine("test arg1 arg2");
      assert.isTrue(result.startsWith("test"));
    });

    it("test extract command from command line with named parameters", () => {
      const result = ParseCommandLine.getCommandFromCommandLine("test x=5 y=10");
      assert.isTrue(result.startsWith("test"));
    });
  });

  describe("parseCommandLine", () => {
    const _testParse = (pInput, pExpectedResult = null, pExpectedArgsLength = 0, pExpectedArgs = null, pExpectedParamsLength = 0, pResultCheck = null) => {
      const tokens = [];
      const args = [];
      const params = {};
      const result = ParseCommandLine.parseCommandLine(pInput, tokens, args, params);

      if (pResultCheck) {
        pResultCheck(result);
      } else {
        assert.equal(result, pExpectedResult);
      }

      assert.equal(args.length, pExpectedArgsLength);
      if (pExpectedArgs !== null) {
        if (Array.isArray(pExpectedArgs) || typeof pExpectedArgs === "object") {
          assert.deepEqual(args[0], pExpectedArgs);
        } else {
          assert.equal(args[0], pExpectedArgs);
        }
      }
      assert.equal(Object.keys(params).length, pExpectedParamsLength);
    };

    const _testParseWithParams = (pInput, pExpectedParams, pExpectedArgs = null) => {
      const tokens = [];
      const args = [];
      const params = {};
      const result = ParseCommandLine.parseCommandLine(pInput, tokens, args, params);

      assert.isNull(result);
      if (pExpectedArgs !== null) {
        assert.equal(args.length, pExpectedArgs);
      } else {
        assert.equal(args.length, 0);
      }
      assert.deepEqual(params, pExpectedParams);
    };

    it("test comprehensive parsing scenarios", () => {
      let result;

      // GENERAL ERROR HANDLING

      _testParse("test", null, 1, "test", 0);

      result = ParseCommandLine.parseCommandLine("{\"test\"", [], [], {});
      assert.isTrue(result.startsWith("No valid dictionary found,"));

      result = ParseCommandLine.parseCommandLine("aap <noot> mies", [], [], {});
      assert.isTrue(result.startsWith("Must fill in all placeholders"));

      // GENERAL WHITESPACE HANDLING

      _testParseWithParams(" name=true", {name: true});
      _testParseWithParams("name=true ", {name: true});

      // NAMED PARAMETERS

      result = ParseCommandLine.parseCommandLine("test=", [], [], {});
      assert.isTrue(result.startsWith("Must have value for named parameter\n"));
      assert.isTrue(result.includes("in: test"));

      result = ParseCommandLine.parseCommandLine("test= arg2 arg3", [], [], {});
      assert.isTrue(result.startsWith("Must have value for named parameter\n"));
      assert.isTrue(result.includes("in: test"));

      result = ParseCommandLine.parseCommandLine("x=1 y=2 x=3", [], [], {});
      assert.isTrue(result.startsWith("Duplicate named variable\n"));
      assert.isTrue(result.includes("in: x"));

      // DICTIONARY

      _testParse("{\"a\":1}", null, 1, {"a": 1}, 0);

      result = ParseCommandLine.parseCommandLine("{\"a}\":1", [], [], {});
      assert.isTrue(result.startsWith("No valid dictionary found,"));

      _testParse("{\"a}\":1}", null, 1, {"a}": 1}, 0);

      result = ParseCommandLine.parseCommandLine("{\"a}\":1}}", [], [], {});
      assert.isTrue(result.startsWith("Valid dictionary, but followed by extra text\n"));
      assert.isTrue(result.includes("dictionary: {\"a}\":1}"));
      assert.isTrue(result.includes("extra: }"));

      // ARRAYS

      _testParse("[1,2]", null, 1, [1, 2], 0);

      result = ParseCommandLine.parseCommandLine("[1,2", [], [], {});
      assert.isTrue(result.startsWith("No valid array found,"));

      // STRINGS WITHOUT QUOTES

      _testParse("string", null, 1, "string", 0);
      _testParse("20180820003411338317", null, 1, "20180820003411338317", 0);

      // DOUBLE-QUOTED-STRINGS

      _testParse("\"string\"", null, 1, "string", 0);

      result = ParseCommandLine.parseCommandLine("\"string", [], [], {});
      assert.isTrue(result.startsWith("No valid double-quoted-string found"));
      assert.isTrue(result.includes("in: \"string"));

      // TRIPLE-DOUBLE-QUOTED-STRINGS

      _testParse("\"\"\"string\"\"\"", null, 1, "string", 0);
      _testParse("\"\"\"abc\"\"def\\ghi\"\"\"", null, 1, "abc\"\"def\\ghi", 0);

      result = ParseCommandLine.parseCommandLine("\"\"\"string", [], [], {});
      assert.isTrue(result.startsWith("No valid triple-quoted-string found"));
      assert.isTrue(result.includes("in: \"\"\"string"));

      result = ParseCommandLine.parseCommandLine("\"\"\"string\"\"", [], [], {});
      assert.isTrue(result.startsWith("No valid triple-quoted-string found"));
      assert.isTrue(result.includes("in: \"\"\"string\"\""));

      // SINGLE-QUOTED-STRINGS (never supported!)

      _testParse("'string'", null, 1, "'string'", 0);
      _testParse("'string", null, 1, "'string", 0);

      // INTEGER

      _testParse("0", null, 1, 0n, 0);
      _testParse("2018082000341133831", null, 1, 2018082000341133831n, 0);
      _testParse("201808200034113383170", null, 1, 201808200034113383170n, 0);
      _testParse("20182820003411338317", null, 1, 20182820003411338317, 0);
      _testParse("9223372036854775807", null, 1, 9223372036854775807n, 0);
      _testParse("9223372036854775808", null, 1, "9223372036854775808", 0);

      // FLOAT

      _testParse("0.", null, 1, 0, 0);
      _testParse(".0", null, 1, 0, 0);
      _testParse("0.0", null, 1, 0.0, 0);
      _testParse("0.0.0", null, 1, "0.0.0", 0);
      _testParse(".", null, 1, ".", 0);
      _testParse("1.0e+99", null, 1, 1e99, 0);
      _testParse("-1.0e+99", null, 1, -1e99, 0);
      _testParse("+1.0e+99", null, 1, 1e99, 0);
      _testParse("1.0e-99", null, 1, 1e-99, 0);
      _testParse("1.0e+999", null, 0, null, 0, pResult => assert.isTrue(pResult.startsWith("Numeric argument has overflowed or is infinity")));

      // HEXADECIMAL

      _testParse("0xFF", null, 1, 255n, 0);
      _testParse("0x10", null, 1, 16n, 0);
      _testParse("-0x10", null, 1, -16n, 0);
      _testParse("0x0", null, 1, 0n, 0);

      const veryLargeHex = "0x" + "f".repeat(256);
      _testParse(veryLargeHex, null, 1, veryLargeHex, 0);

      // BINARY

      _testParse("0b1010", null, 1, 10n, 0);
      _testParse("0b101", null, 1, 5n, 0);
      _testParse("-0b101", null, 1, -5n, 0);
      _testParse("0b0", null, 1, 0n, 0);

      // OCTAL

      _testParse("077", null, 1, 63n, 0);
      _testParse("010", null, 1, 8n, 0);
      _testParse("-010", null, 1, -8n, 0);
      _testParse("00", null, 1, 0n, 0);

      // SEXAGESIMAL

      _testParse("1:30", null, 1, 90n, 0);
      _testParse("1:30:45", null, 1, 5445n, 0);
      _testParse("1:02", null, 1, 62n, 0);
      _testParse("99:00", null, 1, 5940n, 0);
      _testParse("-1:30", null, 1, -90n, 0);
      _testParse("1:99", null, 1, "1:99", 0);
      _testParse("1:30:99", null, 1, "1:30:99", 0);
      _testParse("0:30", null, 1, "0:30", 0);
      _testParse("01:30", null, 1, "01:30", 0);

      // SEXAGESIMAL WITH FRACTIONAL PART

      _testParse("1:30.5", null, 1, 90.5, 0);
      _testParse("2:45:30.75", null, 1, 9930.75, 0);
      _testParse("-1:30.5", null, 1, -90.5, 0);
      _testParse("0:30.5", null, 1, "0:30.5", 0);
      _testParse("1:.2", null, 1, "1:.2", 0);

      // NULL

      _testParse("null", null, 1, null, 0);
      _testParse("Null", null, 1, null, 0);
      _testParse("NULL", null, 1, null, 0);
      _testParse("NUll", null, 1, "NUll", 0);

      // NONE

      _testParse("none", null, 1, "none", 0);
      _testParse("None", null, 1, null, 0);
      _testParse("NONE", null, 1, "NONE", 0);
      _testParse("NOne", null, 1, "NOne", 0);

      // BOOLEAN

      _testParse("true", null, 1, true, 0);
      _testParse("True", null, 1, true, 0);
      _testParse("TRUE", null, 1, true, 0);
      _testParse("TRue", null, 1, "TRue", 0);
      _testParse("false", null, 1, false, 0);
      _testParse("False", null, 1, false, 0);
      _testParse("FALSE", null, 1, false, 0);
      _testParse("FAlse", null, 1, "FAlse", 0);
    });
  });

});
